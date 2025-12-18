/**
 * @file     reglagesController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  2.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour les réglages système (COMPLET)
 */

const db = require('../config/database');
const { sendSuccess, sendError, sendNotFound, sendDbError } = require('../helpers/responseHelper');
const logger = require('../helpers/logger');
const dbHelper = require('../helpers/dbHelper');

/**
 * Afficher la page de réglages système
 */
function showReglages(req, res) {
  const user = req.session.user;
  
  // Récupérer tous les réglages
  const query = 'SELECT * FROM reglages ORDER BY categorie, parametre';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('Erreur récupération réglages:', err);
      return res.status(500).send('Erreur serveur');
    }
    
    // Organiser les réglages par catégorie
    const reglages = {
      seuils: results.filter(r => r.categorie === 'SEUILS'),
      reseau: results.filter(r => r.categorie === 'RESEAU'),
      calibration: results.filter(r => r.categorie === 'CALIBRATION'),
      systeme: results.filter(r => r.categorie === 'SYSTEME')
    };
    
    res.render('pages/reglages', { user, reglages });
  });
}

/**
 * Sauvegarder les seuils de pression
 */
async function savePressureThresholds(req, res) {
  const { pression_min_bassin1, pression_max_bassin1, pression_min_bassin2, pression_max_bassin2 } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  const updates = [
    { param: 'pression_min_bassin1', valeur: pression_min_bassin1 },
    { param: 'pression_max_bassin1', valeur: pression_max_bassin1 },
    { param: 'pression_min_bassin2', valeur: pression_min_bassin2 },
    { param: 'pression_max_bassin2', valeur: pression_max_bassin2 }
  ];
  
  try {
    await dbHelper.batchUpdateReglages(updates, 'SEUILS', userId, username, 
      `Modification seuils pression (${updates.length} paramètres)`);
    res.json({ success: true, message: 'Seuils de pression sauvegardés' });
  } catch (err) {
    return sendDbError(res, err, 'Sauvegarde seuils pression');
  }
}

/**
 * Sauvegarder les seuils de température
 */
async function saveTempThresholds(req, res) {
  const { temp_min_bassin1, temp_max_bassin1 } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  const updates = [
    { param: 'temp_min_bassin1', valeur: temp_min_bassin1 },
    { param: 'temp_max_bassin1', valeur: temp_max_bassin1 }
  ];
  
  try {
    await dbHelper.batchUpdateReglagesWithJournal(updates, 'SEUILS', userId, username,
      'Seuils de température modifiés', 'Les seuils de température ont été mis à jour');
    res.json({ success: true, message: 'Seuils de température sauvegardés' });
  } catch (err) {
    return sendDbError(res, err, 'Sauvegarde seuils température');
  }
}

/**
 * Sauvegarder les seuils de niveau
 */
async function saveLevelThresholds(req, res) {
  const { niveau_min_bassin1, niveau_max_bassin1, niveau_min_bassin2, niveau_max_bassin2 } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  const updates = [
    { param: 'niveau_min_bassin1', valeur: niveau_min_bassin1 },
    { param: 'niveau_max_bassin1', valeur: niveau_max_bassin1 },
    { param: 'niveau_min_bassin2', valeur: niveau_min_bassin2 },
    { param: 'niveau_max_bassin2', valeur: niveau_max_bassin2 }
  ];
  
  try {
    await dbHelper.batchUpdateReglagesWithJournal(updates, 'SEUILS', userId, username,
      'Seuils de niveau modifiés', 'Les seuils de niveau ont été mis à jour');
    res.json({ success: true, message: 'Seuils de niveau sauvegardés' });
  } catch (err) {
    return sendDbError(res, err, 'Sauvegarde seuils niveau');
  }
}

/**
 * Démarrer une calibration de capteur
 */
function startCalibration(req, res) {
  const { capteur, type_capteur, offset } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  // Enregistrer dans l'historique de calibration
  const query = `
    INSERT INTO calibration_history (capteur, type_capteur, offset, utilisateur_id, notes)
    VALUES (?, ?, ?, ?, 'Calibration manuelle')
  `;
  
  db.query(query, [capteur, type_capteur, offset, userId], (err, result) => {
    if (err) {
      console.error('Erreur calibration:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    // Mettre à jour le réglage de calibration
    const paramNom = `offset_${type_capteur.toLowerCase()}_${capteur.split('_').pop()}`;
    const updateQuery = `
      UPDATE reglages 
      SET valeur = ?, modifie_par = ? 
      WHERE categorie = 'CALIBRATION' AND parametre = ?
    `;
    
    db.query(updateQuery, [offset, userId, paramNom], (err2) => {
      // Logger
      const info = `Calibration capteur | Calibration du capteur ${capteur} - Offset: ${offset}`;
      const logQuery = `
        INSERT INTO journal (Type, UserLogin, ReqTime, Info)
        VALUES ('CALIBRATION', ?, NOW(), ?)
      `;
      
      db.query(logQuery, [
        username,
        info
      ]);
      
      res.json({ 
        success: true, 
        message: `Calibration du capteur ${capteur} terminée`,
        calibration_id: result.insertId
      });
    });
  });
}

/**
 * Obtenir l'historique de calibration
 */
function getCalibrationHistory(req, res) {
  const query = `
    SELECT ch.*, u.Utilisateur as utilisateur_nom
    FROM calibration_history ch
    LEFT JOIN paneauram u ON ch.utilisateur_id = u.ID
    ORDER BY ch.timestamp DESC
    LIMIT 50
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('Erreur historique calibration:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    res.json({ success: true, historique: results });
  });
}

/**
 * Tester la connexion Raspberry Pi
 */
function testRaspiConnection(req, res) {
  const mqttService = require('../services/mqttService');
  
  const status = mqttService.getMQTTStatus();
  
  if (status.connected) {
    res.json({ 
      success: true, 
      connected: true,
      message: 'Connexion MQTT active avec les Raspberry Pi'
    });
  } else {
    res.json({ 
      success: false, 
      connected: false,
      message: 'Aucune connexion MQTT détectée'
    });
  }
}

/**
 * Sauvegarder les paramètres réseau
 */
async function saveNetworkSettings(req, res) {
  const { mqtt_broker, mqtt_port, camera_url } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  const updates = [
    { param: 'mqtt_broker', valeur: mqtt_broker },
    { param: 'mqtt_port', valeur: mqtt_port },
    { param: 'camera_url', valeur: camera_url }
  ];
  
  try {
    await dbHelper.batchUpdateReglagesWithJournal(updates, 'RESEAU', userId, username,
      'Paramètres réseau modifiés', 'Les paramètres réseau ont été mis à jour');
    res.json({ success: true, message: 'Paramètres réseau sauvegardés (redémarrage requis)' });
  } catch (err) {
    return sendDbError(res, err, 'Sauvegarde paramètres réseau');
  }
}

module.exports = {
  showReglages,
  savePressureThresholds,
  saveTempThresholds,
  saveLevelThresholds,
  startCalibration,
  getCalibrationHistory,
  testRaspiConnection,
  saveNetworkSettings
};
