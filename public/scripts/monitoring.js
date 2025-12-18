/**
 * @file     monitoring.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     17/12/2025
 * @brief    PFI - Panneau RAM - Script de monitoring temps réel
 * @details  Gère l'affichage temps réel des 6 unités via MQTT
 */

/**
 * Vérifier statut MQTT
 */
async function checkMQTTStatus() {
    try {
        const response = await fetch('/api/status/mqtt');
        const data = await response.json();
        
        const indicator = document.getElementById('mqttIndicator');
        const statusText = document.getElementById('mqttStatusText');
        
        if (data.connected) {
            indicator.className = 'status-indicator status-on';
            statusText.textContent = 'MQTT Connecte';
        } else {
            indicator.className = 'status-indicator status-off';
            statusText.textContent = 'MQTT Deconnecte (Donnees simulees)';
        }
    } catch (err) {
        console.error('Erreur vérification MQTT:', err);
    }
}

/**
 * Rafraîchir toutes les données
 */
async function refreshAllData() {
    try {
        const response = await fetch('/api/realtime/all');
        const data = await response.json();
        
        console.log('[MONITORING] Donnees recues:', data);
        
        if (data.success) {
            console.log('[MONITORING] Mise a jour des widgets...');
            updatePowerMeter(data.data.powermeter);
            updatePanneauRAM(data.data.panneau_ram);
            updateGranudoseur(data.data.melangeur);
            updateBalance(data.data.balance);
            updateAspirateur(data.data.aspiration);
            updateValvesPurge(data.data.valves_purge);
            
            document.getElementById('lastUpdate').textContent = new Date().toLocaleTimeString();
        } else {
            console.error('[MONITORING] Erreur dans reponse:', data);
        }
    } catch (err) {
        console.error('[MONITORING] Erreur rafraichissement donnees:', err);
    }
}

/**
 * Mise à jour Power Meter
 * @param {Object} data - Données powermeter (Van, Vbn, Vab, Ia, Ib, KW, KWh, FP)
 */
function updatePowerMeter(data) {
    if (!data) return;
    
    document.getElementById('pm-van').textContent = (data.Van || 0).toFixed(1) + ' V';
    document.getElementById('pm-vbn').textContent = (data.Vbn || 0).toFixed(1) + ' V';
    document.getElementById('pm-vab').textContent = (data.Vab || 0).toFixed(1) + ' V';
    document.getElementById('pm-ia').textContent = (data.Ia || 0).toFixed(2) + ' A';
    document.getElementById('pm-ib').textContent = (data.Ib || 0).toFixed(2) + ' A';
    document.getElementById('pm-kw').textContent = (data.KW || 0).toFixed(0) + ' W';
    document.getElementById('pm-kwh').textContent = (data.KWh || 0).toFixed(3) + ' Wh';
    document.getElementById('pm-fp').textContent = (data.FP || 0).toFixed(2) + ' %';
}

/**
 * Mise à jour Panneau RAM
 * @param {Object} data - Données panneau (niveau1, niveau2, temp1, valves, pompe)
 */
function updatePanneauRAM(data) {
    if (!data) return;
    
    // Niveaux avec barres de progression
    const niveau1 = data.niveau1 || 0;
    const niveau2 = data.niveau2 || 0;
    document.getElementById('pr-niveau1').textContent = niveau1.toFixed(0) + ' %';
    document.getElementById('pr-niveau1-bar').style.width = niveau1 + '%';
    document.getElementById('pr-niveau2').textContent = niveau2.toFixed(0) + ' %';
    document.getElementById('pr-niveau2-bar').style.width = niveau2 + '%';
    
    // Température
    const temp1 = data.temp1 || 0;
    document.getElementById('pr-temp1').textContent = temp1.toFixed(1) + ' °C';
    
    // Valves 1-4 : pourcentage avec barres
    const valves = data.valves || [0, 0, 0, 0, 'off', 'off'];
    for (let i = 0; i < 4; i++) {
        const valveNum = i + 1;
        const valveValue = valves[i] || 0;
        document.getElementById(`pr-valve${valveNum}`).textContent = valveValue.toFixed(0) + ' %';
        document.getElementById(`pr-valve${valveNum}-bar`).style.width = valveValue + '%';
    }
    
    // Valves 5-6 : ON/OFF
    updateStatus('pr-valve5-status', 'pr-valve5', valves[4] === 'on' || valves[4] === true, 'ON', 'OFF');
    updateStatus('pr-valve6-status', 'pr-valve6', valves[5] === 'on' || valves[5] === true, 'ON', 'OFF');
    
    // Pompe : ON/OFF
    const pompe = data.pompe || false;
    updateStatus('pr-pompe-status', 'pr-pompe', pompe === 'on' || pompe === true, 'ON', 'OFF');
}

/**
 * Mise à jour Granudoseur (Mélangeur)
 * @param {Object} data - Données mélangeur (motA, motB, motC, recetteStatut)
 */
function updateGranudoseur(data) {
    if (!data) return;
    
    // Moteurs A, B, C : ON/OFF
    updateStatus('mel-motA-status', 'mel-motA', data.motA === 'on' || data.motA === true, 'ON', 'OFF');
    updateStatus('mel-motB-status', 'mel-motB', data.motB === 'on' || data.motB === true, 'ON', 'OFF');
    updateStatus('mel-motC-status', 'mel-motC', data.motC === 'on' || data.motC === true, 'ON', 'OFF');
    
    // Statut recette
    const recetteStatut = data.recetteStatut || '---';
    document.getElementById('mel-recette').textContent = recetteStatut;
}

/**
 * Mise à jour Balance
 * @param {Object} data - Données balance (poids, tare, unite)
 */
function updateBalance(data) {
    if (!data) return;
    
    const unite = data.unite || 'kg';
    const poids = data.poids || 0;
    const tare = data.tare || 0;
    
    document.getElementById('bal-poids').textContent = poids.toFixed(2) + ' ' + unite;
    document.getElementById('bal-tare').textContent = tare.toFixed(2) + ' ' + unite;
    document.getElementById('bal-unite').textContent = unite;
}

/**
 * Mise à jour Aspirateur
 * @param {Object} data - Données aspirateur (nivA, nivB, nivC, sequence)
 */
function updateAspirateur(data) {
    if (!data) return;
    
    // Niveaux des contenants A, B, C avec barres de progression
    const nivA = data.nivA || 0;
    const nivB = data.nivB || 0;
    const nivC = data.nivC || 0;
    
    document.getElementById('asp-niva').textContent = nivA.toFixed(0) + ' %';
    document.getElementById('asp-niva-bar').style.width = nivA + '%';
    
    document.getElementById('asp-nivb').textContent = nivB.toFixed(0) + ' %';
    document.getElementById('asp-nivb-bar').style.width = nivB + '%';
    
    document.getElementById('asp-nivc').textContent = nivC.toFixed(0) + ' %';
    document.getElementById('asp-nivc-bar').style.width = nivC + '%';
    
    // Statut de la séquence
    const sequence = data.sequence || '---';
    document.getElementById('asp-sequence').textContent = sequence;
}

/**
 * Mise à jour Valves de Purge
 * @param {Object} data - Données valves purge (ouverture_pb, ouverture_gb)
 */
function updateValvesPurge(data) {
    if (!data) return;
    
    const ouverturePB = data.ouverture_pb || 0;
    const ouvertureGB = data.ouverture_gb || 0;
    
    document.getElementById('vp-pb').textContent = ouverturePB.toFixed(0) + ' %';
    document.getElementById('vp-pb-bar').style.width = ouverturePB + '%';
    
    document.getElementById('vp-gb').textContent = ouvertureGB.toFixed(0) + ' %';
    document.getElementById('vp-gb-bar').style.width = ouvertureGB + '%';
}

/**
 * Fonction utilitaire pour mettre à jour statut ON/OFF
 * @param {string} indicatorId - ID de l'indicateur visuel
 * @param {string} textId - ID du texte
 * @param {boolean} isOn - État ON/OFF
 * @param {string} onText - Texte si ON
 * @param {string} offText - Texte si OFF
 */
function updateStatus(indicatorId, textId, isOn, onText, offText) {
    const indicator = document.getElementById(indicatorId);
    const text = document.getElementById(textId);
    
    if (!indicator || !text) return;
    
    if (isOn) {
        indicator.className = 'status-indicator status-on';
        text.textContent = onText;
    } else {
        indicator.className = 'status-indicator status-off';
        text.textContent = offText;
    }
}

/**
 * Initialisation au chargement de la page
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('[MONITORING] Initialisation...');
    
    // Première vérification
    checkMQTTStatus();
    refreshAllData();
    
    // Rafraîchir toutes les 2 secondes
    const monitoringInterval = setInterval(() => {
        console.log('[MONITORING] Rafraichissement automatique...');
        refreshAllData();
        checkMQTTStatus();
    }, 2000);
    
    // Nettoyer l'intervalle au déchargement de la page
    window.addEventListener('beforeunload', () => {
        console.log('[MONITORING] Nettoyage intervalle...');
        if (monitoringInterval) {
            clearInterval(monitoringInterval);
        }
    });
});
