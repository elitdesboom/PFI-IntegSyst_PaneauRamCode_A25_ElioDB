/**
 * @file dashboard.js
 * @author Éliott Desbordes-Boom
 * @version 1.0
 * @date 2025-01-XX
 * 
 * @brief Script principal du Dashboard - Contrôles manuels et caméra
 * 
 * @details Gère:
 * - Contrôle des valves proportionnelles (GB, PB, EC, EF)
 * - Contrôle des valves ON/OFF (EEC, EEF)
 * - Contrôle de la pompe
 * - Contrôle des moteurs du mélangeur (A, B, C)
 * - Contrôle de l'aspirateur (séquences)
 * - Affichage du flux caméra MJPEG
 * - Vérification du statut MQTT toutes les 5 secondes
 */

// ========================================================================
// VARIABLES GLOBALES
// ========================================================================

let refreshInterval;
let cameraVisible = false;

// ========================================================================
// STATUT MQTT
// ========================================================================

/**
 * Vérifie le statut de connexion du broker MQTT
 */
async function checkMQTTStatus() {
    try {
        const response = await fetch('/api/status/mqtt');
        const data = await response.json();
        
        const statusDot = document.getElementById('mqttDot');
        const statusText = document.getElementById('mqttStatus');
        
        if (data.connected) {
            statusDot.className = 'status-dot status-on';
            statusText.textContent = 'MQTT Connecte';
        } else {
            statusDot.className = 'status-dot status-off';
            statusText.textContent = 'MQTT Deconnecte';
        }
    } catch (err) {
        console.error('Erreur MQTT status:', err);
    }
}

// ========================================================================
// CONTRÔLE CAMÉRA
// ========================================================================

/**
 * Toggle l'affichage du flux caméra MJPEG
 */
function toggleCamera() {
    const section = document.getElementById('cameraSection');
    const status = document.getElementById('cameraStatus');
    const stream = document.getElementById('cameraStream');
    const loading = document.getElementById('cameraLoading');
    const error = document.getElementById('cameraError');
    
    if (!cameraVisible) {
        // Afficher la caméra
        section.style.display = 'block';
        status.textContent = 'Flux vidéo actif - Cliquez pour masquer';
        cameraVisible = true;
        
        // Charger le flux
        loading.style.display = 'block';
        error.style.display = 'none';
        stream.style.display = 'none';
        
        // Définir la source du flux MJPEG
        stream.src = '/api/camera/stream';
        
        // Gérer le chargement
        stream.onload = () => {
            loading.style.display = 'none';
            stream.style.display = 'block';
        };
        
        stream.onerror = () => {
            loading.style.display = 'none';
            error.style.display = 'block';
        };
        
        // Scroll vers la caméra
        setTimeout(() => {
            section.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    } else {
        // Masquer la caméra
        section.style.display = 'none';
        status.textContent = 'Cliquez pour afficher/masquer le flux video';
        cameraVisible = false;
        
        // Arrêter le flux en vidant la source
        stream.src = '';
    }
}

// ========================================================================
// CONTRÔLES PANNEAU RAM
// ========================================================================

/**
 * Contrôle une valve ON/OFF (EEC, EEF)
 * @param {string} valveName - Nom de la valve (ValveEEC, ValveEEF)
 * @param {string} state - État: 'on' ou 'off'
 */
async function controlValveOnOff(valveName, state) {
    // console.log(`[DEBUG] controlValveOnOff appelée - Valve: ${valveName}, State: ${state}`);
    try {
        const url = `/api/panneau/valve/${valveName}`;
        const payload = { state: state };
        // console.log(`[DEBUG] URL: ${url}`);
        // console.log(`[DEBUG] Payload:`, payload);
        
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        // console.log(`[DEBUG] Response status: ${res.status}`);
        const data = await res.json();
        // console.log(`[DEBUG] Response data:`, data);
        
        if (data.success) {
            console.log(`✓ ${valveName} -> ${state.toUpperCase()}`);
        } else {
            console.error(`✗ Erreur ${valveName}:`, data.error);
        }
    } catch (err) {
        console.error(`✗ Erreur communication ${valveName}:`, err.message);
        console.error(`✗ Stack:`, err);
    }
}

/**
 * Contrôle la pompe du panneau RAM
 * @param {string} state - État: 'on' ou 'off'
 */
async function controlPump(state) {
    const result = await apiControlPump(state);
    logApiResult(result, 'Pompe');
}

// ========================================================================
// CONTRÔLES MÉLANGEUR
// ========================================================================

/**
 * Contrôle un moteur du mélangeur
 * @param {string} moteur - Moteur: 'motA', 'motB', 'motC'
 * @param {string} state - État: 'on' ou 'off'
 */
async function controlMoteur(moteur, state) {
    const result = await apiControlMoteur(moteur, state);
    logApiResult(result, moteur.toUpperCase());
}

// ========================================================================
// CONTRÔLES ASPIRATEUR
// ========================================================================

/**
 * Envoie une commande de séquence à l'aspirateur
 * @param {string} command - Commande: 'GO' ou 'STOP'
 */
async function controlAspiration(command) {
    const result = await apiControlAspiration(command);
    logApiResult(result, `Aspiration ${command}`);
}

/**
 * Affiche le résultat d'une commande API dans la console
 * @param {Object} result - Résultat de l'API
 * @param {string} label - Label pour identifier la commande
 */
function logApiResult(result, label) {
    if (result.success) {
        console.log(`✓ ${label}: Succès`);
    } else {
        console.error(`✗ ${label}: ${result.error || 'Erreur inconnue'}`);
    }
}

// ========================================================================
// INITIALISATION
// ========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Vérification initiale du statut MQTT
    checkMQTTStatus();
    
    // Auto-refresh MQTT status toutes les 5 secondes
    refreshInterval = setInterval(() => {
        checkMQTTStatus();
    }, 5000);
    
    // Nettoyage à la fermeture
    window.addEventListener('beforeunload', () => {
        if (refreshInterval) clearInterval(refreshInterval);
    });
    
    // ========================================================================
    // SLIDERS VALVES PROPORTIONNELLES (0-100%)
    // ========================================================================
    
    const proportionalValves = ['valveGB', 'valvePB', 'valveEC', 'valveEF'];
    proportionalValves.forEach(valveName => {
        const slider = document.getElementById(valveName);
        const valSpan = document.getElementById(valveName + 'Val');
        
        if (slider && valSpan) {
            // Mise à jour de l'affichage en temps réel
            slider.addEventListener('input', function() {
                valSpan.textContent = this.value;
            });
            
            // Envoi de la commande lors du relâchement
            slider.addEventListener('change', async function() {
                let val = parseInt(this.value);
                
                // Validation stricte 0-100
                if (isNaN(val) || val < 0 || val > 100) {
                    console.error(`Valeur invalide: ${val}. Doit être entre 0 et 100.`);
                    this.value = Math.max(0, Math.min(100, val || 0));
                    valSpan.textContent = this.value;
                    return;
                }
                
                const valveDisplay = valveName.replace('valve', 'Valve');
                try {
                    const res = await fetch(`/api/panneau/valve/${valveDisplay}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ pourcentage: val })
                    });
                    const data = await res.json();
                    if (data.success) {
                        console.log(`✓ ${valveDisplay} -> ${val}%`);
                    } else {
                        console.error('Erreur:', data.error);
                    }
                } catch (err) {
                    console.error('Erreur communication:', err.message);
                }
            });
        }
    });
});
