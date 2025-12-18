/**
 * @file journal.js
 * @author Éliott Desbordes-Boom
 * @version 1.0
 * @date 2025-01-XX
 * 
 * @brief Script principal de la page Journal des événements
 * 
 * @details Gère:
 * - Chargement des événements depuis l'API (/journal/events)
 * - Statistiques (aujourd'hui, semaine, alarmes, commandes)
 * - Pagination (20 événements par page)
 * - Filtres: recherche, type, sévérité, période, utilisateur (Critère 1.14)
 * - Rapports: par utilisateur, par plage de dates (Critère 1.14)
 * - Export (CSV/PDF) - en développement
 * - Purge anciens événements (>90 jours) - en développement
 */

// ========================================================================
// VARIABLES GLOBALES
// ========================================================================

let currentPage = 1;
const eventsPerPage = 20;
let totalEvents = 0;

// ========================================================================
// CHARGEMENT DES DONNÉES
// ========================================================================

/**
 * Charge les statistiques depuis l'API /journal/statistics
 */
async function loadStatistics() {
    try {
        const response = await fetch('/journal/statistics');
        const data = await response.json();
        
        if (data.success && data.stats) {
            document.getElementById('statToday').textContent = data.stats.today || 0;
            document.getElementById('statWeek').textContent = data.stats.week || 0;
            
            // Compter les alarmes et commandes
            let alarmes = 0;
            let commandes = 0;
            if (data.stats.byType) {
                data.stats.byType.forEach(item => {
                    if (item.type === 'ALARME') alarmes = item.count;
                    if (item.type === 'COMMANDE' || item.type === 'LOG_CMD') commandes += item.count;
                });
            }
            document.getElementById('statAlarmes').textContent = alarmes;
            document.getElementById('statCommandes').textContent = commandes;
        }
    } catch (err) {
        console.error('Erreur chargement statistiques:', err);
    }
}

/**
 * Charge les événements depuis l'API avec filtres et pagination
 * @param {Object} filters - Filtres: type, severity, userId, limit, offset
 */
async function loadEvents(filters = {}) {
    try {
        filters.limit = eventsPerPage;
        filters.offset = (currentPage - 1) * eventsPerPage;
        
        const params = new URLSearchParams(filters);
        const response = await fetch(`/journal/events?${params}`);
        const data = await response.json();
        
        if (data.success) {
            displayEvents(data.events);
            totalEvents = data.count || 0;
            updatePagination();
        }
    } catch (err) {
        console.error('Erreur chargement événements:', err);
    }
}

/**
 * Affiche les événements dans le DOM
 * @param {Array} events - Liste des événements à afficher
 */
function displayEvents(events) {
    const container = document.querySelector('.events-list');
    if (!container) return;
    
    if (events.length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: var(--spacing-xl); color: var(--color-text-dim);"><p>Aucun événement trouvé</p></div>';
        return;
    }
    
    container.innerHTML = events.map(event => {
        const date = new Date(event.timestamp);
        const dateStr = date.toLocaleString('fr-CA');
        
        let badgeHtml = '';
        let itemClass = '';
        let iconHtml = '>';
        
        // Définir la classe selon le type
        if (event.type === 'COMMANDE' || event.type === 'LOG_CMD') {
            itemClass = 'command';
            iconHtml = '>';
        }
        if (event.type === 'ALARME') {
            itemClass = 'alarm';
            iconHtml = '!';
            badgeHtml = '<span class="event-badge critical-badge">ALARME</span>';
        }
        if (event.type === 'SYSTEME') {
            itemClass = 'system';
            iconHtml = 'i';
        }
        
        return `
            <div class="event-item ${itemClass}" data-type="${event.type}">
                <div class="event-icon">
                    <span>${iconHtml}</span>
                </div>
                <div class="event-content">
                    <div class="event-header">
                        <span class="event-time">${dateStr}</span>
                        ${badgeHtml}
                        <span class="event-type">${event.type}</span>
                    </div>
                    <div class="event-message">
                        <p><strong>Utilisateur:</strong> ${event.utilisateur_nom || 'SYSTÈME'}</p>
                        <p>${event.message}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ========================================================================
// PAGINATION
// ========================================================================

/**
 * Met à jour l'affichage de la pagination
 */
function updatePagination() {
    const totalPages = Math.ceil(totalEvents / eventsPerPage);
    document.getElementById('pageInfo').textContent = 
        `Page ${currentPage} sur ${totalPages} (${totalEvents} événements)`;
    document.getElementById('lastPageBtn').onclick = () => changePage(totalPages);
}

/**
 * Change la page courante
 * @param {string|number} action - 'prev', 'next', ou numéro de page
 */
function changePage(action) {
    const totalPages = Math.ceil(totalEvents / eventsPerPage);
    
    if (action === 'prev' && currentPage > 1) {
        currentPage--;
    } else if (action === 'next' && currentPage < totalPages) {
        currentPage++;
    } else if (typeof action === 'number' && action >= 1 && action <= totalPages) {
        currentPage = action;
    }
    
    loadEvents();
}

// ========================================================================
// FILTRES
// ========================================================================

/**
 * Filtre par type d'événement
 * @param {string} type - Type: 'all', 'alarm', 'command', 'system', 'user'
 */
function filterByType(type) {
    // Mettre à jour les boutons actifs
    document.querySelectorAll('.filters-bar .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Mapping des types de boutons vers les types de données
    const typeMapping = {
        'all': null,
        'alarm': 'ALARME',
        'command': ['COMMANDE', 'LOG_CMD'],
        'system': 'SYSTEME',
        'user': 'UTILISATEUR'
    };
    
    // Filtrer les événements
    const events = document.querySelectorAll('.event-item');
    events.forEach(eventItem => {
        if (type === 'all') {
            eventItem.style.display = 'flex';
        } else {
            const eventType = eventItem.dataset.type;
            const matchTypes = Array.isArray(typeMapping[type]) ? typeMapping[type] : [typeMapping[type]];
            
            if (matchTypes.includes(eventType)) {
                eventItem.style.display = 'flex';
            } else {
                eventItem.style.display = 'none';
            }
        }
    });
}

/**
 * Filtre par sévérité
 * @param {string} severity - Sévérité: 'all', 'info', 'warning', 'critical'
 */
function filterBySeverity(severity) {
    // Mettre à jour les boutons actifs
    document.querySelectorAll('.severity-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Mapping des sévérités de boutons vers les sévérités de données
    const severityMapping = {
        'all': null,
        'info': 'INFO',
        'warning': 'WARNING',
        'critical': 'CRITICAL'
    };
    
    // Filtrer les événements
    const events = document.querySelectorAll('.event-item');
    events.forEach(eventItem => {
        if (severity === 'all') {
            eventItem.style.display = 'flex';
        } else {
            const eventSeverity = eventItem.dataset.severity;
            if (eventSeverity === severityMapping[severity]) {
                eventItem.style.display = 'flex';
            } else {
                eventItem.style.display = 'none';
            }
        }
    });
}

/**
 * Filtre par période
 * @param {string} period - Période: 'today', 'week', 'month', 'custom'
 */
function filterByPeriod(period) {
    const customRange = document.getElementById('customDateRange');
    
    if (period === 'custom') {
        customRange.style.display = 'flex';
    } else {
        customRange.style.display = 'none';
        // TODO: Filtrer selon la période sélectionnée
        console.log('Période sélectionnée:', period);
    }
}

/**
 * Applique le filtre de dates personnalisé
 */
function applyCustomDateFilter() {
    const dateFrom = document.getElementById('dateFrom').value;
    const dateTo = document.getElementById('dateTo').value;
    
    if (!dateFrom || !dateTo) {
        alert('ERREUR\\n\\nVeuillez sélectionner une date de début et de fin.');
        return;
    }
    
    // Charger les événements pour la plage de dates
    loadEventsByDateRange(dateFrom, dateTo);
}

/**
 * Réinitialise tous les filtres
 */
function clearFilters() {
    const searchInput = document.getElementById('searchInput');
    const periodFilter = document.getElementById('periodFilter');
    
    if (searchInput) searchInput.value = '';
    if (periodFilter) periodFilter.value = 'week';
    
    // Réafficher tous les événements
    document.querySelectorAll('.event-item').forEach(eventItem => {
        eventItem.style.display = 'flex';
    });
    
    // Recharger tous les événements
    loadEvents();
}

// ========================================================================
// CRITÈRE 1.14 - RAPPORTS PAR UTILISATEUR ET DATES
// ========================================================================

/**
 * Filtre les événements par utilisateur (Critère 1.14)
 * @param {string} username - Nom d'utilisateur ou 'all'
 */
function filterByUser(username) {
    if (username === 'all') {
        loadEvents({ userId: '' });
    } else {
        loadEvents({ userId: username });
    }
}

/**
 * Génère un rapport pour un utilisateur spécifique (Critère 1.14)
 */
async function generateUserReport() {
    const userSelect = document.getElementById('userFilter');
    const username = userSelect.value;
    
    if (username === 'all') {
        return;
    }
    
    try {
        const response = await fetch(`/journal/rapport/utilisateur/${encodeURIComponent(username)}`);
        const data = await response.json();
        
        if (data.success) {
            console.log('Rapport utilisateur:', data);
        }
    } catch (err) {
        console.error('Erreur rapport utilisateur:', err);
    }
}

/**
 * Charge les événements pour une plage de dates (Critère 1.14)
 * @param {string} dateFrom - Date de début (YYYY-MM-DD)
 * @param {string} dateTo - Date de fin (YYYY-MM-DD)
 */
async function loadEventsByDateRange(dateFrom, dateTo) {
    try {
        const response = await fetch(`/journal/rapport/dates?dateFrom=${dateFrom}&dateTo=${dateTo}`);
        const data = await response.json();
        
        if (data.success) {
            alert(`RAPPORT PAR DATES\\n\\n` +
                  `Du ${dateFrom} au ${dateTo}\\n` +
                  `Total événements: ${data.total}\\n\\n` +
                  `Voir la console pour les détails par jour.`);
            console.log('Rapport par dates:', data);
            // Mettre à jour l'affichage avec les événements
            displayEvents(data.events);
        } else {
            alert('Erreur lors de la génération du rapport');
        }
    } catch (err) {
        console.error('Erreur rapport dates:', err);
        alert('Erreur de communication avec le serveur');
    }
}

// ========================================================================
// EXPORT ET PURGE (EN DÉVELOPPEMENT)
// ========================================================================

/**
 * Exporte le journal en CSV ou PDF
 * @param {string} format - Format: 'csv' ou 'pdf'
 */
function exportJournal(format) {
    // Note: username sera injecté par EJS lors du rendu
    console.log('Export demandé - Format:', format);
    alert('EXPORT EN COURS\n\nFormat: ' + format.toUpperCase() + '\nLe fichier sera téléchargé automatiquement.\n(Fonctionnalité en développement)');
}

/**
 * Supprime les événements de plus de 90 jours
 */
function purgeOldEvents() {
    if (confirm('ATTENTION\n\nSupprimer les événements de plus de 90 jours?\n\nCette action est IRREVERSIBLE.')) {
        console.log('Purge demandée');
        alert('PURGE EN COURS\n\nLes événements de plus de 90 jours seront supprimés.\n(Fonctionnalité en développement)');
    }
}

// ========================================================================
// INITIALISATION
// ========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Charger les données initiales
    loadStatistics();
    loadEvents();
    
    // Barre de recherche
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const events = document.querySelectorAll('.event-item');
            
            events.forEach(event => {
                const message = event.querySelector('.event-message').textContent.toLowerCase();
                if (message.includes(searchTerm)) {
                    event.style.display = 'flex';
                } else {
                    event.style.display = 'none';
                }
            });
        });
    }
});
