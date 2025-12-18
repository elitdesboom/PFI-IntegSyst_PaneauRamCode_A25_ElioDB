/**
 * @file rapports.js
 * @author Éliott Desbordes-Boom
 * @version 1.0
 * @date 2025-01-XX
 * 
 * @brief Script principal de la page Rapports - Génération de rapports d'activité
 * 
 * @details Gère:
 * - Rapport Type 1: Par plage de dates (toutes commandes/alarmes entre 2 dates)
 * - Rapport Type 2: Par utilisateur (toute l'activité d'un utilisateur)
 * - Statistiques détaillées (total, par type, par sévérité)
 * - Export CSV (fonctionnalité à implémenter)
 * - Journal de génération en temps réel
 */

// ========================================================================
// VARIABLES GLOBALES
// ========================================================================

let users = [];
let currentDateReport = null;
let currentUserReport = null;

// ========================================================================
// JOURNAL DE GÉNÉRATION
// ========================================================================

/**
 * Ajoute une entrée au journal de génération
 * @param {string} message - Message à afficher
 * @param {string} type - Type: 'info', 'success', 'error'
 */
function addLog(message, type = 'info') {
    const logDiv = document.getElementById('generationLog');
    if (!logDiv) return;
    
    const now = new Date().toLocaleTimeString('fr-CA', { hour12: false });
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.textContent = `[${now}] ${message}`;
    logDiv.insertBefore(entry, logDiv.firstChild);
    
    // Limiter à 50 entrées
    if (logDiv.children.length > 50) {
        logDiv.removeChild(logDiv.lastChild);
    }
}

// ========================================================================
// CHARGEMENT DES UTILISATEURS
// ========================================================================

/**
 * Charge la liste des utilisateurs pour le rapport Type 2
 */
async function loadUsers() {
    try {
        const response = await fetch('/profils/list');
        const data = await response.json();
        
        if (data.success && data.utilisateurs) {
            users = data.utilisateurs;
            
            const select = document.getElementById('userId');
            if (select) {
                select.innerHTML = '<option value="">-- Sélectionner --</option>' +
                    users.map(u => `<option value="${u.id}">${u.utilisateur_nom} (${u.niveau_nom})</option>`).join('');
            }
            
            addLog(`${users.length} utilisateur(s) chargé(s)`, 'success');
        }
    } catch (err) {
        addLog('Erreur chargement utilisateurs: ' + err.message, 'error');
    }
}

// ========================================================================
// RAPPORT TYPE 1 - PAR PLAGE DE DATES
// ========================================================================

/**
 * Gère la soumission du formulaire de rapport par dates
 */
async function handleDateRangeReport(event) {
    event.preventDefault();
    
    const formData = {
        dateDebut: document.getElementById('dateDebut').value,
        dateFin: document.getElementById('dateFin').value,
        typeFiltre: document.getElementById('typeFiltre').value
    };
    
    addLog(`Génération rapport ${formData.dateDebut} - ${formData.dateFin}...`, 'info');
    
    try {
        const response = await fetch('/api/reports/date-range', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentDateReport = data.rapport;
            renderDateReport();
            const exportBtn = document.getElementById('exportDateCSV');
            if (exportBtn) exportBtn.disabled = false;
            addLog(`✅ Rapport généré: ${data.rapport.statistiques.total} événement(s)`, 'success');
        } else {
            addLog('Erreur: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

/**
 * Affiche le rapport par dates
 */
function renderDateReport() {
    const stats = currentDateReport.statistiques;
    
    // Statistiques
    const statsHTML = `
        <div class="stat-card">
            <div class="stat-label">TOTAL</div>
            <div class="stat-value">${stats.total}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">COMMANDES</div>
            <div class="stat-value">${stats.par_type.COMMANDE || 0}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">ALARMES</div>
            <div class="stat-value">${stats.par_type.ALARME || 0}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">CONNEXIONS</div>
            <div class="stat-value">${stats.par_type.CONNEXION || 0}</div>
        </div>
    `;
    document.getElementById('reportDateStats').innerHTML = statsHTML;
    
    // Tableau événements
    const tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>DATE/HEURE</th>
                    <th>TYPE</th>
                    <th>SÉVÉRITÉ</th>
                    <th>UTILISATEUR</th>
                    <th>TITRE</th>
                    <th>MESSAGE</th>
                </tr>
            </thead>
            <tbody>
                ${currentDateReport.evenements.map(e => `
                    <tr>
                        <td>${new Date(e.timestamp).toLocaleString('fr-CA')}</td>
                        <td>${e.type}</td>
                        <td class="severity-${e.severite}">${e.severite}</td>
                        <td>${e.utilisateur_nom || 'Système'}</td>
                        <td>${e.titre}</td>
                        <td>${e.message}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    document.getElementById('reportDateTable').innerHTML = tableHTML;
    document.getElementById('reportDateResult').style.display = 'block';
}

// ========================================================================
// RAPPORT TYPE 2 - PAR UTILISATEUR
// ========================================================================

/**
 * Gère la soumission du formulaire de rapport par utilisateur
 */
async function handleUserReport(event) {
    event.preventDefault();
    
    const userId = document.getElementById('userId').value;
    if (!userId) {
        addLog('Erreur: Sélectionner un utilisateur', 'error');
        return;
    }
    
    addLog(`Génération rapport utilisateur ID ${userId}...`, 'info');
    
    try {
        const response = await fetch(`/api/reports/user/${userId}`);
        const data = await response.json();
        
        if (data.success) {
            currentUserReport = data.rapport;
            renderUserReport();
            const exportBtn = document.getElementById('exportUserCSV');
            if (exportBtn) exportBtn.disabled = false;
            addLog(`✅ Rapport généré: ${data.rapport.statistiques.total} activité(s)`, 'success');
        } else {
            addLog('Erreur: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

/**
 * Affiche le rapport utilisateur
 */
function renderUserReport() {
    const user = currentUserReport.utilisateur;
    const stats = currentUserReport.statistiques;
    
    // Informations utilisateur
    const userInfoHTML = `
        <div class="user-info-row">
            <span class="user-info-label">Utilisateur:</span>
            <span class="user-info-value">${user.nom}</span>
        </div>
        <div class="user-info-row">
            <span class="user-info-label">Niveau d'accès:</span>
            <span class="user-info-value">${user.niveau}</span>
        </div>
        <div class="user-info-row">
            <span class="user-info-label">Première activité:</span>
            <span class="user-info-value">${stats.premiere_activite ? new Date(stats.premiere_activite).toLocaleString('fr-CA') : 'N/A'}</span>
        </div>
        <div class="user-info-row">
            <span class="user-info-label">Dernière activité:</span>
            <span class="user-info-value">${stats.derniere_activite ? new Date(stats.derniere_activite).toLocaleString('fr-CA') : 'N/A'}</span>
        </div>
    `;
    document.getElementById('reportUserInfo').innerHTML = userInfoHTML;
    
    // Statistiques
    const statsHTML = `
        <div class="stat-card">
            <div class="stat-label">TOTAL</div>
            <div class="stat-value">${stats.total}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">COMMANDES</div>
            <div class="stat-value">${stats.par_type.COMMANDE || 0}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">ALARMES</div>
            <div class="stat-value">${stats.par_type.ALARME || 0}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">CONNEXIONS</div>
            <div class="stat-value">${stats.par_type.CONNEXION || 0}</div>
        </div>
    `;
    document.getElementById('reportUserStats').innerHTML = statsHTML;
    
    // Tableau activités
    const tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>DATE/HEURE</th>
                    <th>TYPE</th>
                    <th>SÉVÉRITÉ</th>
                    <th>TITRE</th>
                    <th>MESSAGE</th>
                </tr>
            </thead>
            <tbody>
                ${currentUserReport.activites.map(a => `
                    <tr>
                        <td>${new Date(a.timestamp).toLocaleString('fr-CA')}</td>
                        <td>${a.type}</td>
                        <td class="severity-${a.severite}">${a.severite}</td>
                        <td>${a.titre}</td>
                        <td>${a.message}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    document.getElementById('reportUserTable').innerHTML = tableHTML;
    document.getElementById('reportUserResult').style.display = 'block';
}

// ========================================================================
// EXPORT CSV
// ========================================================================

/**
 * Exporte le rapport de dates en CSV
 */
function exportDateCSV() {
    addLog('Export CSV rapport plage dates - Fonctionnalité à implémenter', 'info');
    // TODO: Appeler /api/reports/export avec currentDateReport
}

/**
 * Exporte le rapport utilisateur en CSV
 */
function exportUserCSV() {
    addLog('Export CSV rapport utilisateur - Fonctionnalité à implémenter', 'info');
    // TODO: Appeler /api/reports/export avec currentUserReport
}

// ========================================================================
// INITIALISATION
// ========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialiser dates (aujourd'hui)
    const today = new Date().toISOString().split('T')[0];
    const dateDebutEl = document.getElementById('dateDebut');
    const dateFinEl = document.getElementById('dateFin');
    if (dateDebutEl) dateDebutEl.value = today;
    if (dateFinEl) dateFinEl.value = today;
    
    // Charger utilisateurs
    loadUsers();
    
    // Formulaire rapport par dates
    const dateForm = document.getElementById('reportDateRangeForm');
    if (dateForm) {
        dateForm.addEventListener('submit', handleDateRangeReport);
    }
    
    // Formulaire rapport par utilisateur
    const userForm = document.getElementById('reportUserForm');
    if (userForm) {
        userForm.addEventListener('submit', handleUserReport);
    }
    
    // Boutons export CSV
    const exportDateBtn = document.getElementById('exportDateCSV');
    if (exportDateBtn) {
        exportDateBtn.addEventListener('click', exportDateCSV);
    }
    
    const exportUserBtn = document.getElementById('exportUserCSV');
    if (exportUserBtn) {
        exportUserBtn.addEventListener('click', exportUserCSV);
    }
});
