/**
 * @file     reportsService.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Service génération rapports
 * @details  Requis PFI: "Produire des rapports d'activité des utilisateurs et faire le tri parmi ceux-ci"
 *           - Rapport 1: Commandes/alarmes pour plage dates
 *           - Rapport 2: Commandes/alarmes d'un usager spécifique
 */

const db = require('../config/database');

/**
 * Générer rapport par plage de dates
 * @param {string} dateDebut - Date début (YYYY-MM-DD)
 * @param {string} dateFin - Date fin (YYYY-MM-DD)
 * @param {string} typeFiltre - Type filtre: 'all', 'COMMANDE', 'ALARME'
 */
function generateDateRangeReport(dateDebut, dateFin, typeFiltre = 'all') {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT 
        j.id,
        j.timestamp,
        j.type,
        j.severite,
        j.utilisateur_nom,
        j.titre,
        j.message,
        j.metadata
      FROM journal j
      WHERE DATE(j.timestamp) BETWEEN ? AND ?
    `;
    
    const params = [dateDebut, dateFin];
    
    if (typeFiltre !== 'all') {
      query += ' AND j.type = ?';
      params.push(typeFiltre);
    }
    
    query += ' ORDER BY j.timestamp DESC';
    
    db.query(query, params, (err, results) => {
      if (err) {
        return reject(err);
      }
      
      // Statistiques
      const stats = {
        total: results.length,
        par_type: {},
        par_severite: {},
        par_utilisateur: {}
      };
      
      results.forEach(row => {
        // Par type
        stats.par_type[row.type] = (stats.par_type[row.type] || 0) + 1;
        
        // Par sévérité
        if (row.severite) {
          stats.par_severite[row.severite] = (stats.par_severite[row.severite] || 0) + 1;
        }
        
        // Par utilisateur
        if (row.utilisateur_nom) {
          stats.par_utilisateur[row.utilisateur_nom] = (stats.par_utilisateur[row.utilisateur_nom] || 0) + 1;
        }
      });
      
      resolve({
        periode: { debut: dateDebut, fin: dateFin },
        statistiques: stats,
        evenements: results
      });
    });
  });
}

/**
 * Générer rapport pour un utilisateur spécifique
 * @param {number} userId - ID utilisateur
 */
function generateUserReport(userId) {
  return new Promise((resolve, reject) => {
    // Récupérer infos utilisateur
    const userQuery = 'SELECT Utilisateur, NivAcces, TxtNom FROM paneauram WHERE ID = ?';
    
    db.query(userQuery, [userId], (err, userResults) => {
      if (err) {
        return reject(err);
      }
      
      if (userResults.length === 0) {
        return reject(new Error('Utilisateur introuvable'));
      }
      
      const user = userResults[0];
      
      // Récupérer toutes activités utilisateur
      const activityQuery = `
        SELECT 
          id,
          timestamp,
          type,
          severite,
          titre,
          message,
          metadata
        FROM journal
        WHERE utilisateur_id = ?
        ORDER BY timestamp DESC
      `;
      
      db.query(activityQuery, [userId], (err, results) => {
        if (err) {
          return reject(err);
        }
        
        // Statistiques
        const stats = {
          total: results.length,
          par_type: {},
          par_severite: {},
          premiere_activite: results.length > 0 ? results[results.length - 1].timestamp : null,
          derniere_activite: results.length > 0 ? results[0].timestamp : null
        };
        
        results.forEach(row => {
          stats.par_type[row.type] = (stats.par_type[row.type] || 0) + 1;
          if (row.severite) {
            stats.par_severite[row.severite] = (stats.par_severite[row.severite] || 0) + 1;
          }
        });
        
        resolve({
          utilisateur: {
            id: userId,
            nom: user.Utilisateur,
            niveau: user.NivAcces,
            description: user.TxtNom
          },
          statistiques: stats,
          activites: results
        });
      });
    });
  });
}

/**
 * Exporter rapport en CSV
 * @param {Array} data - Données à exporter
 * @param {string} type - Type rapport
 */
function exportToCSV(data, type) {
  let csv = '';
  
  if (type === 'daterange') {
    csv = 'Timestamp,Type,Sévérité,Utilisateur,Titre,Message\n';
    data.evenements.forEach(row => {
      csv += `"${row.timestamp}","${row.type}","${row.severite || ''}","${row.utilisateur_nom || ''}","${row.titre}","${row.message}"\n`;
    });
  } else if (type === 'user') {
    csv = 'Timestamp,Type,Sévérité,Titre,Message\n';
    data.activites.forEach(row => {
      csv += `"${row.timestamp}","${row.type}","${row.severite || ''}","${row.titre}","${row.message}"\n`;
    });
  }
  
  return csv;
}

module.exports = {
  generateDateRangeReport,
  generateUserReport,
  exportToCSV
};
