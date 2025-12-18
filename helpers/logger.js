/**
 * @file     logger.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  2.0
 * @date     12/12/2025
 * @brief    PFI - Panneau RAM - Système de journalisation CONFORME annexe I
 * @details  Requis PFI: "Lorsqu'une commande est émise, notification ajoutée dans journal
 *           contenant description commande, date/heure, identifiant usager"
 *           Structure table: LogID, Type (LOG_CMD), UserLogin, ReqTime, Info
 */

const db = require('../config/database');

/**
 * Types conformes à l'annexe I du cahier des charges
 */
const EventTypes = {
  LOG_CMD: 'LOG_CMD'
};

/**
 * Logger une commande utilisateur (conforme annexe I)
 * @param {string} userLogin - Login de l'utilisateur
 * @param {string} typeCommande - Type de commande (ex: "ValveGB", "Pompe", "Mode")
 * @param {string|number} niveauDemande - Niveau ou etat demande (ex: "75%", "on", "auto")
 * @param {string} mqttTopic - Topic MQTT associe (optionnel)
 */
function logCommande(userLogin, typeCommande, niveauDemande, mqttTopic = '') {
  const info = `Commande: ${typeCommande} | Niveau: ${niveauDemande}${mqttTopic ? ' | Topic: ' + mqttTopic : ''}`;
  
  const query = `
    INSERT INTO journal (Type, UserLogin, ReqTime, Info)
    VALUES (?, ?, NOW(), ?)
  `;
  
  db.query(query, [EventTypes.LOG_CMD, userLogin, info], (err) => {
    if (err) {
      console.error('Erreur log commande:', err);
    }
  });
}

/**
 * Recuperer toutes les commandes d'un utilisateur
 * @param {string} userLogin - Login utilisateur
 * @param {Function} callback - Callback(err, results)
 */
function getCommandesUtilisateur(userLogin, callback) {
  const query = `
    SELECT LogID, Type, UserLogin, ReqTime, Info
    FROM journal
    WHERE UserLogin = ? AND Type = 'LOG_CMD'
    ORDER BY ReqTime DESC
  `;
  
  db.query(query, [userLogin], callback);
}

/**
 * Recuperer toutes les commandes pour une plage de dates
 * @param {Date} dateDebut - Date debut
 * @param {Date} dateFin - Date fin
 * @param {Function} callback - Callback(err, results)
 */
function getCommandesPlage(dateDebut, dateFin, callback) {
  const query = `
    SELECT LogID, Type, UserLogin, ReqTime, Info
    FROM journal
    WHERE Type = 'LOG_CMD'
    AND ReqTime BETWEEN ? AND ?
    ORDER BY ReqTime DESC
  `;
  
  db.query(query, [dateDebut, dateFin], callback);
}

/**
 * Recuperer tout le journal (commandes + alarmes) pour une plage de dates
 * @param {Date} dateDebut - Date debut
 * @param {Date} dateFin - Date fin
 * @param {Function} callback - Callback(err, results)
 */
function getJournalComplet(dateDebut, dateFin, callback) {
  const query = `
    SELECT LogID, Type, UserLogin, ReqTime, Info
    FROM journal
    WHERE ReqTime BETWEEN ? AND ?
    ORDER BY ReqTime DESC
  `;
  
  db.query(query, [dateDebut, dateFin], callback);
}

/**
 * Vider completement le journal (ATTENTION: operation irreversible)
 */
function viderJournal(callback) {
  const query = 'TRUNCATE TABLE journal';
  
  db.query(query, (err) => {
    if (err) {
      console.error('Erreur vidage journal:', err);
    }
    if (callback) callback(err);
  });
}

module.exports = {
  EventTypes,
  logCommande,
  getCommandesUtilisateur,
  getCommandesPlage,
  getJournalComplet,
  viderJournal
};

