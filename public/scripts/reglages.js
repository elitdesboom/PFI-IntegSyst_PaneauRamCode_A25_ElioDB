/**
 * @file reglages.js
 * @author Éliott Desbordes-Boom
 * @version 1.0
 * @date 2025-01-XX
 * 
 * @brief Script principal de la page Réglages - Configuration système (Niveau 3+)
 * 
 * @details Gère:
 * - Onglets: Seuils d'alarme, Paramètres système, Calibration, Réseau
 * - Seuils: Pression, Température, Débit, Niveaux
 * - Paramètres: Acquisition, Temporisation, Mode opératoire
 * - Calibration: Capteurs, Historique
 * - Réseau: IP, Raspberry Pi, Backup
 */

// ========================================================================
// GESTION DES ONGLETS
// ========================================================================

/**
 * Change d'onglet
 * @param {string} tabName - Nom de l'onglet: 'seuils', 'parametres', 'calibration', 'reseau'
 */
function switchTab(tabName) {
    // Désactiver tous les onglets et contenus
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    // Activer l'onglet sélectionné
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        if (btn.textContent.includes('SEUILS') && tabName === 'seuils') btn.classList.add('active');
        if (btn.textContent.includes('PARAMETRES') && tabName === 'parametres') btn.classList.add('active');
        if (btn.textContent.includes('CALIBRATION') && tabName === 'calibration') btn.classList.add('active');
        if (btn.textContent.includes('RESEAU') && tabName === 'reseau') btn.classList.add('active');
    });
    
    // Activer le contenu correspondant
    const content = document.getElementById(tabName);
    if (content) {
        content.classList.add('active');
    }
}

// ========================================================================
// SAUVEGARDE DES SEUILS
// ========================================================================

/**
 * Sauvegarde les seuils de pression
 */
function savePressureSettings() {
    const data = {
        criticalMax: document.getElementById('pressureCriticalMax').value,
        warningMax: document.getElementById('pressureWarningMax').value,
        warningMin: document.getElementById('pressureWarningMin').value,
        criticalMin: document.getElementById('pressureCriticalMin').value
    };
    saveSettings('pressure', data);
}

/**
 * Sauvegarde les seuils de température
 */
function saveTempSettings() {
    const data = {
        criticalMax: document.getElementById('tempCriticalMax').value,
        warningMax: document.getElementById('tempWarningMax').value,
        nominal: document.getElementById('tempNominal').value
    };
    saveSettings('temperature', data);
}

/**
 * Sauvegarde les seuils de débit
 */
function saveFlowSettings() {
    const data = {
        nominal: document.getElementById('flowNominal').value,
        criticalMin: document.getElementById('flowCriticalMin').value,
        warningMin: document.getElementById('flowWarningMin').value
    };
    saveSettings('flow', data);
}

/**
 * Sauvegarde les seuils de niveau
 */
function saveLevelSettings() {
    const data = {
        max: document.getElementById('levelMax').value,
        warningMin: document.getElementById('levelWarningMin').value,
        criticalMin: document.getElementById('levelCriticalMin').value
    };
    saveSettings('level', data);
}

// ========================================================================
// SAUVEGARDE DES PARAMÈTRES SYSTÈME
// ========================================================================

/**
 * Sauvegarde les paramètres d'acquisition
 */
function saveAcquisitionSettings() {
    const data = {
        samplingRate: document.getElementById('samplingRate').value,
        saveInterval: document.getElementById('saveInterval').value,
        historyDays: document.getElementById('historyDays').value
    };
    saveSettings('acquisition', data);
}

/**
 * Sauvegarde les paramètres de temporisation
 */
function saveTimingSettings() {
    const data = {
        alarmAckDelay: document.getElementById('alarmAckDelay').value,
        emergencyDelay: document.getElementById('emergencyDelay').value,
        commandTimeout: document.getElementById('commandTimeout').value
    };
    saveSettings('timing', data);
}

/**
 * Sauvegarde les paramètres de mode opératoire
 */
function saveModeSettings() {
    const data = {
        mode: document.getElementById('operatingMode').value,
        autoRestart: document.getElementById('autoRestart').checked,
        notifications: document.getElementById('notificationsEnabled').checked
    };
    saveSettings('mode', data);
}

// ========================================================================
// SAUVEGARDE DES PARAMÈTRES RÉSEAU
// ========================================================================

/**
 * Sauvegarde les paramètres réseau du superviseur
 */
function saveNetworkSettings() {
    const data = {
        ip: document.getElementById('ipAddress').value,
        subnet: document.getElementById('subnetMask').value,
        gateway: document.getElementById('gateway').value,
        dns: document.getElementById('dnsPrimary').value
    };
    saveSettings('network', data);
}

/**
 * Sauvegarde les paramètres Raspberry Pi
 */
function saveRaspiSettings() {
    const data = {
        ip: document.getElementById('raspiIP').value,
        port: document.getElementById('raspiPort').value,
        timeout: document.getElementById('raspiTimeout').value
    };
    saveSettings('raspberry', data);
}

/**
 * Sauvegarde les paramètres de backup
 */
function saveBackupSettings() {
    const data = {
        server: document.getElementById('backupServer').value,
        interval: document.getElementById('backupInterval').value,
        auto: document.getElementById('autoBackup').checked
    };
    saveSettings('backup', data);
}

// ========================================================================
// FONCTION GÉNÉRIQUE DE SAUVEGARDE
// ========================================================================

/**
 * Fonction générique pour sauvegarder les paramètres
 * @param {string} category - Catégorie des paramètres
 * @param {Object} data - Données à sauvegarder
 */
function saveSettings(category, data) {
    // TODO: Envoyer au backend via API
    console.log('Sauvegarde des paramètres:', category, data);
    alert('PARAMETRES ENREGISTRES\n\nCategorie: ' + category.toUpperCase() + '\nLes modifications seront appliquees au prochain redemarrage.');
}

// ========================================================================
// CALIBRATION
// ========================================================================

/**
 * Démarre le processus de calibration
 * @param {string} type - Type de capteur
 * @param {string} id - ID du capteur
 */
function startCalibration(type, id) {
    console.log('Démarrage calibration:', type, id);
    const modal = document.getElementById('calibrationModal');
    if (modal) {
        modal.style.display = 'flex';
    }
    // TODO: Processus de calibration réel
}

/**
 * Ferme le modal de calibration
 */
function closeCalibrationModal() {
    const modal = document.getElementById('calibrationModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

/**
 * Affiche l'historique de calibration
 * @param {string} type - Type de capteur
 * @param {string} id - ID du capteur
 */
function viewCalibrationHistory(type, id) {
    console.log('Historique calibration:', type, id);
    alert('HISTORIQUE DE CALIBRATION\n\n(Fonctionnalite en developpement)');
}

// ========================================================================
// TEST DE CONNEXION
// ========================================================================

/**
 * Test la connexion avec un Raspberry Pi
 */
function testRaspiConnection() {
    const ip = document.getElementById('raspiIP');
    if (ip) {
        console.log('Test de connexion Raspberry Pi:', ip.value);
        // TODO: Tester la connexion réelle via API
        alert('TEST DE CONNEXION\n\nIP: ' + ip.value + '\n\nStatut: TIMEOUT (Appareil non accessible)');
    }
}

// ========================================================================
// ACTIONS GLOBALES
// ========================================================================

/**
 * Restaure les paramètres par défaut
 */
function resetToDefault() {
    if (confirm('ATTENTION\n\nRestaurer tous les parametres aux valeurs par defaut?\n\nCette action ne peut pas etre annulee.')) {
        // TODO: Restaurer valeurs par défaut via API
        console.log('Restauration valeurs par défaut');
        alert('PARAMETRES RESTAURES\n\nLes valeurs par defaut ont ete appliquees.');
        location.reload();
    }
}

/**
 * Exporte la configuration système
 */
function exportSettings() {
    // TODO: Générer fichier de configuration JSON via API
    console.log('Export de la configuration');
    alert('EXPORT DE CONFIGURATION\n\nLe fichier sera genere au format JSON.\n(Fonctionnalite en developpement)');
}

// ========================================================================
// INITIALISATION
// ========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Fermer modal en cliquant à l'extérieur
    window.onclick = function(event) {
        const modal = document.getElementById('calibrationModal');
        if (event.target === modal) {
            closeCalibrationModal();
        }
    };
});
