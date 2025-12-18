/**
 * @file     dbHelper.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     17/12/2025
 * @brief    PFI - Helper pour batch updates DB (élimine duplication dans reglagesController)
 */

const db = require('../config/database');
const logger = require('./logger');

/**
 * Effectue des mises à jour en batch sur la table reglages
 * @param {Array} updates - [{param: 'nom', valeur: 'valeur'}]
 * @param {string} categorie - Catégorie des réglages (SEUILS, RESEAU, etc.)
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 * @param {string} logMessage - Message pour le journal
 * @returns {Promise}
 */
function batchUpdateReglages(updates, categorie, userId, username, logMessage) {
  return new Promise((resolve, reject) => {
    let completed = 0;
    const total = updates.length;
    let hasError = false;

    if (total === 0) {
      return reject(new Error('Aucune mise à jour à effectuer'));
    }

    updates.forEach(u => {
      const query = `UPDATE reglages SET valeur = ?, modifie_par = ? WHERE categorie = ? AND parametre = ?`;
      
      db.query(query, [u.valeur, userId, categorie, u.param], (err) => {
        if (err && !hasError) {
          hasError = true;
          return reject(err);
        }
        
        completed++;
        
        if (completed === total && !hasError) {
          // Logger la modification
          logger.logCommande(
            username,
            'MODIFICATION_REGLAGES',
            logMessage,
            'RAM/reglages/save'
          );
          
          resolve({ success: true, updated: total });
        }
      });
    });
  });
}

/**
 * Effectue des mises à jour en batch avec logging dans journal
 * @param {Array} updates - [{param: 'nom', valeur: 'valeur'}]
 * @param {string} categorie - Catégorie des réglages
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 * @param {string} titre - Titre pour le journal
 * @param {string} message - Message pour le journal
 * @returns {Promise}
 */
function batchUpdateReglagesWithJournal(updates, categorie, userId, username, titre, message) {
  return new Promise((resolve, reject) => {
    let completed = 0;
    const total = updates.length;
    let hasError = false;

    if (total === 0) {
      return reject(new Error('Aucune mise à jour à effectuer'));
    }

    updates.forEach(u => {
      const query = `UPDATE reglages SET valeur = ?, modifie_par = ? WHERE categorie = ? AND parametre = ?`;
      
      db.query(query, [u.valeur, userId, categorie, u.param], (err) => {
        if (err && !hasError) {
          hasError = true;
          return reject(err);
        }
        
        completed++;
        
        if (completed === total && !hasError) {
          // Logger dans journal
          const info = `${titre} | ${message}`;
          const logQuery = `
            INSERT INTO journal (Type, UserLogin, ReqTime, Info)
            VALUES ('SYSTEME', ?, NOW(), ?)
          `;
          
          db.query(logQuery, [username, info], (logErr) => {
            if (logErr) {
              console.warn('Erreur logging journal:', logErr);
            }
            resolve({ success: true, updated: total });
          });
        }
      });
    });
  });
}

module.exports = {
  batchUpdateReglages,
  batchUpdateReglagesWithJournal
};
