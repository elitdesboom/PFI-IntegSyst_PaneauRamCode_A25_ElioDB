/**
 * @file     api-utils.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     17/12/2025
 * @brief    Utilitaires pour requêtes API côté client (élimine 8x duplications)
 */

/**
 * Effectue une requête API avec gestion d'erreur unifiée
 * @param {string} url - URL de l'API
 * @param {string} method - Méthode HTTP (GET, POST, PUT, DELETE)
 * @param {Object} data - Données à envoyer (null pour GET)
 * @returns {Promise<Object>} - Réponse JSON
 */
async function apiRequest(url, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: { 'Content-Type': 'application/json' }
    };
    
    if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!result.success && result.error) {
            console.error(`Erreur API (${url}):`, result.error);
        }
        
        return result;
    } catch (err) {
        console.error(`Erreur réseau (${url}):`, err.message);
        return { success: false, error: err.message };
    }
}

/**
 * Contrôle un moteur du mélangeur
 * @param {string} moteur - Moteur (motA, motB, motC)
 * @param {string} state - État (on, off)
 * @returns {Promise<Object>}
 */
async function apiControlMoteur(moteur, state) {
    return apiRequest(`/api/melangeur/${moteur}`, 'POST', { state });
}

/**
 * Contrôle une valve (proportionnelle ou TOR)
 * @param {string} valveName - Nom de la valve
 * @param {number|string} value - Pourcentage (0-100) ou état (on/off)
 * @returns {Promise<Object>}
 */
async function apiControlValve(valveName, value) {
    const data = typeof value === 'number' 
        ? { pourcentage: value } 
        : { state: value };
    return apiRequest(`/api/panneau/valve/${valveName}`, 'POST', data);
}

/**
 * Contrôle la pompe
 * @param {string} state - État (on, off)
 * @returns {Promise<Object>}
 */
async function apiControlPump(state) {
    return apiRequest('/api/panneau/pump', 'POST', { state });
}

/**
 * Contrôle l'aspirateur
 * @param {string} command - Commande (GO, STOP)
 * @returns {Promise<Object>}
 */
async function apiControlAspiration(command) {
    return apiRequest('/api/aspirateur/force', 'POST', { command: command });
}

/**
 * Récupère les données temps réel d'une unité
 * @param {string} unit - Unité (panneau, melangeur, balance, powermeter, valves_purge, aspiration)
 * @returns {Promise<Object>}
 */
async function getRealtimeData(unit) {
    return apiRequest(`/api/realtime/${unit}`, 'GET');
}

/**
 * Affiche un message de succès/erreur dans la console
 * @param {Object} result - Résultat de l'API
 * @param {string} action - Action effectuée (pour logs)
 */
function logApiResult(result, action) {
    if (result.success) {
        console.log(`✓ ${action} - Succès:`, result.message || 'OK');
    } else {
        console.error(`✗ ${action} - Erreur:`, result.error || 'Erreur inconnue');
    }
}
