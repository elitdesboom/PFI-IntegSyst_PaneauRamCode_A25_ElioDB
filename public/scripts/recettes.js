/**
 * @file recettes.js
 * @author Éliott Desbordes-Boom
 * @version 1.0
 * @date 2025-01-XX
 * 
 * @brief Script principal de la page Recettes - Gestion des recettes du mélangeur
 * 
 * @details Gère:
 * - Création de recettes (3 ingrédients avec quantités en grammes)
 * - Liste et affichage des recettes sauvegardées
 * - Exécution de recettes (envoi MQTT)
 * - Suppression de recettes
 * - Journal d'exécution en temps réel
 * - Horloge système
 */

// ========================================================================
// VARIABLES GLOBALES
// ========================================================================

let recettes = [];

// ========================================================================
// HORLOGE TEMPS RÉEL
// ========================================================================

/**
 * Met à jour l'horloge en temps réel
 */
function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('fr-CA', { hour12: false });
    const dateStr = now.toLocaleDateString('fr-CA');
    const clockEl = document.querySelector('.clock');
    if (clockEl) {
        clockEl.textContent = `${dateStr} ${timeStr}`;
    }
}

// ========================================================================
// JOURNAL D'EXÉCUTION
// ========================================================================

/**
 * Ajoute une entrée au journal d'exécution
 * @param {string} message - Message à afficher
 * @param {string} type - Type: 'info', 'success', 'error'
 */
function addLog(message, type = 'info') {
    const logDiv = document.getElementById('executionLog');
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
// CHARGEMENT ET AFFICHAGE DES RECETTES
// ========================================================================

/**
 * Charge les recettes depuis l'API /recettes/list
 */
async function loadRecettes() {
    try {
        const response = await fetch('/recettes/list');
        const data = await response.json();
        
        if (data.success) {
            recettes = data.recettes;
            renderRecettes();
            addLog(`${recettes.length} recette(s) chargée(s)`, 'success');
        } else {
            addLog('Erreur chargement recettes: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

/**
 * Affiche les recettes dans le tableau
 */
function renderRecettes() {
    const tbody = document.getElementById('recettesBody');
    if (!tbody) return;
    
    if (recettes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #ffa500;">Aucune recette créée</td></tr>';
        return;
    }
    
    tbody.innerHTML = recettes.map(r => {
        const createdDate = new Date(r.created_at).toLocaleString('fr-CA');
        const lastExecDate = r.last_execution ? new Date(r.last_execution).toLocaleString('fr-CA') : 'Jamais';
        
        return `
            <tr>
                <td>${r.id}</td>
                <td><strong>${r.nom}</strong></td>
                <td>${r.ingredient1_qty} g</td>
                <td>${r.ingredient2_qty} g</td>
                <td>${r.ingredient3_qty} g</td>
                <td>${r.total_weight} g</td>
                <td>${createdDate}</td>
                <td>${lastExecDate}</td>
                <td>${r.execution_count || 0}</td>
                <td>
                    <button class="btn-execute" onclick="executeRecette(${r.id}, '${r.nom.replace(/'/g, "\\'")}')">
                        EXÉCUTER
                    </button>
                    <button class="btn-delete" onclick="deleteRecette(${r.id}, '${r.nom.replace(/'/g, "\\'")}')">
                        SUPPRIMER
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// ========================================================================
// CRÉATION DE RECETTE
// ========================================================================

/**
 * Gère la soumission du formulaire de création de recette
 */
async function handleCreateRecette(event) {
    event.preventDefault();
    
    const formData = {
        nom: document.getElementById('recetteName').value,
        ingredient1_qty: parseFloat(document.getElementById('ingredient1').value) || 0,
        ingredient2_qty: parseFloat(document.getElementById('ingredient2').value) || 0,
        ingredient3_qty: parseFloat(document.getElementById('ingredient3').value) || 0
    };
    
    // Validation: au moins un ingrédient
    if (formData.ingredient1_qty === 0 && formData.ingredient2_qty === 0 && formData.ingredient3_qty === 0) {
        addLog('Erreur: Au moins un ingrédient doit avoir une quantité > 0', 'error');
        return;
    }
    
    addLog(`Création de "${formData.nom}"...`, 'info');
    
    try {
        const response = await fetch('/recettes/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`Recette "${formData.nom}" créée avec succès (ID: ${data.id})`, 'success');
            document.getElementById('createRecipeForm').reset();
            loadRecettes();
        } else {
            addLog('Erreur création: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

// ========================================================================
// EXÉCUTION DE RECETTE
// ========================================================================

/**
 * Exécute une recette (envoi MQTT)
 * @param {number} id - ID de la recette
 * @param {string} nom - Nom de la recette
 */
async function executeRecette(id, nom) {
    if (!confirm(`Exécuter la recette "${nom}"?\nCela enverra les commandes au mélangeur.`)) {
        return;
    }
    
    addLog(`Exécution de "${nom}" en cours...`, 'info');
    
    try {
        const response = await fetch(`/recettes/execute/${id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`Recette "${nom}" exécutée avec succès`, 'success');
            addLog(`Séquence MQTT envoyée: ${data.etapes_count} étapes`, 'info');
            loadRecettes(); // Rafraîchir compteur exécutions
        } else {
            addLog('Erreur exécution: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

// ========================================================================
// SUPPRESSION DE RECETTE
// ========================================================================

/**
 * Supprime une recette
 * @param {number} id - ID de la recette
 * @param {string} nom - Nom de la recette
 */
async function deleteRecette(id, nom) {
    if (!confirm(`Supprimer la recette "${nom}"?\nCette action est irréversible.`)) {
        return;
    }
    
    try {
        const response = await fetch(`/recettes/delete/${id}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`Recette "${nom}" supprimee`, 'success');
            loadRecettes();
        } else {
            addLog('Erreur suppression: ' + data.error, 'error');
        }
    } catch (err) {
        addLog('Erreur réseau: ' + err.message, 'error');
    }
}

// ========================================================================
// INITIALISATION
// ========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Démarrer l'horloge
    setInterval(updateClock, 1000);
    updateClock();
    
    // Charger les recettes au démarrage
    loadRecettes();
    
    // Formulaire de création
    const createForm = document.getElementById('createRecipeForm');
    if (createForm) {
        createForm.addEventListener('submit', handleCreateRecette);
    }
    
    // Bouton rafraîchir
    const refreshBtn = document.getElementById('refreshRecipes');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            addLog('Rafraîchissement...', 'info');
            loadRecettes();
        });
    }
});
