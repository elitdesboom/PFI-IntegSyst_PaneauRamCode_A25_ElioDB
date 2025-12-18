/**
 * @file     journalController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  2.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour le journal d'événements (COMPLET)
 */

const db = require('../config/database');
const { sendSuccess, sendError, sendNotFound, sendDbError } = require('../helpers/responseHelper');

/**
 * Afficher la page du journal d'événements
 */
function showJournal(req, res) {
  const user = req.session.user;
  
  // Récupérer la liste des utilisateurs pour le filtre
  const usersQuery = `
    SELECT DISTINCT UserLogin 
    FROM journal 
    WHERE UserLogin IS NOT NULL 
    ORDER BY UserLogin ASC
  `;
  
  db.query(usersQuery, (err, users) => {
    if (err) {
      console.error('Erreur récupération utilisateurs:', err);
      return res.render('pages/journal', { user, users: [] });
    }
    
    res.render('pages/journal', { user, users });
  });
}

/**
 * Récupérer les événements (API avec filtres)
 */
function getEvents(req, res) {
  const type = req.query.type || 'all';
  const severity = req.query.severity || 'all';
  const search = req.query.search || '';
  const dateFrom = req.query.dateFrom || '';
  const dateTo = req.query.dateTo || '';
  const userId = req.query.userId || '';
  const limit = parseInt(req.query.limit) || 20;
  const offset = parseInt(req.query.offset) || 0;
  
  // Query pour compter le total
  let countQuery = 'SELECT COUNT(*) as total FROM journal WHERE 1=1';
  const countParams = [];
  
  // Query pour récupérer les événements
  let query = 'SELECT LogID as id, Type as type, UserLogin as utilisateur_nom, ReqTime as timestamp, Info as message FROM journal WHERE 1=1';
  const params = [];
  
  if (type !== 'all') {
    query += ' AND Type = ?';
    countQuery += ' AND Type = ?';
    params.push(type);
    countParams.push(type);
  }
  
  if (search) {
    query += ' AND Info LIKE ?';
    countQuery += ' AND Info LIKE ?';
    params.push(`%${search}%`);
    countParams.push(`%${search}%`);
  }
  
  if (dateFrom) {
    query += ' AND ReqTime >= ?';
    countQuery += ' AND ReqTime >= ?';
    params.push(dateFrom);
    countParams.push(dateFrom);
  }
  
  if (dateTo) {
    query += ' AND ReqTime <= ?';
    countQuery += ' AND ReqTime <= ?';
    params.push(dateTo + ' 23:59:59');
    countParams.push(dateTo + ' 23:59:59');
  }
  
  if (userId) {
    query += ' AND UserLogin = ?';
    countQuery += ' AND UserLogin = ?';
    params.push(userId);
    countParams.push(userId);
  }
  
  query += ' ORDER BY ReqTime DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  // D'abord compter le total
  db.query(countQuery, countParams, (err, countResult) => {
    if (err) {
      console.error('Erreur comptage événements:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    const total = countResult[0].total;
    
    // Ensuite récupérer les événements
    db.query(query, params, (err, results) => {
      if (err) {
        console.error('Erreur récupération événements:', err);
        return res.status(500).json({ success: false, error: err.message });
      }
      
      res.json({ 
        success: true, 
        events: results, 
        count: total,
        page: Math.floor(offset / limit) + 1,
        totalPages: Math.ceil(total / limit)
      });
    });
  });
}

/**
 * Obtenir les statistiques
 */
function getStatistics(req, res) {
  const queries = {
    total: 'SELECT COUNT(*) as count FROM journal',
    today: 'SELECT COUNT(*) as count FROM journal WHERE DATE(ReqTime) = CURDATE()',
    week: 'SELECT COUNT(*) as count FROM journal WHERE ReqTime >= DATE_SUB(NOW(), INTERVAL 7 DAY)',
    byType: 'SELECT Type as type, COUNT(*) as count FROM journal GROUP BY Type',
    topUsers: `
      SELECT UserLogin as utilisateur_nom, COUNT(*) as count 
      FROM journal 
      WHERE UserLogin IS NOT NULL 
      GROUP BY UserLogin 
      ORDER BY count DESC 
      LIMIT 5
    `
  };
  
  const stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;
  
  Object.keys(queries).forEach(key => {
    db.query(queries[key], (err, results) => {
      if (!err) {
        if (key === 'total' || key === 'today' || key === 'week') {
          stats[key] = results[0].count;
        } else {
          stats[key] = results;
        }
      }
      
      completed++;
      
      if (completed === total) {
        res.json({ success: true, stats });
      }
    });
  });
}

/**
 * Exporter le journal (CSV ou PDF)
 */
function exportJournal(req, res) {
  const format = req.query.format || 'csv';
  const type = req.query.type || 'all';
  const dateFrom = req.query.dateFrom || '';
  const dateTo = req.query.dateTo || '';
  
  let query = 'SELECT LogID as id, Type as type, UserLogin as utilisateur_nom, ReqTime as timestamp, Info as message FROM journal WHERE 1=1';
  const params = [];
  
  if (type !== 'all') {
    query += ' AND Type = ?';
    params.push(type);
  }
  
  if (dateFrom) {
    query += ' AND ReqTime >= ?';
    params.push(dateFrom);
  }
  
  if (dateTo) {
    query += ' AND ReqTime <= ?';
    params.push(dateTo + ' 23:59:59');
  }
  
  query += ' ORDER BY ReqTime DESC';
  
  db.query(query, params, (err, results) => {
    if (err) {
      console.error('Erreur export journal:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    if (format === 'csv') {
      // Générer CSV
      let csv = 'ID,Timestamp,Type,Utilisateur,Message\n';
      
      results.forEach(e => {
        csv += `${e.id},"${e.timestamp}","${e.type}","${e.utilisateur_nom || 'SYSTEME'}",`;
        csv += `"${e.message.replace(/"/g, '""')}"\n`;
      });
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=journal_export.csv');
      res.send(csv);
    } else {
      // Pour PDF, retourner les données
      res.json({ success: true, data: results, format: 'pdf' });
    }
  });
}

/**
 * Purger les anciens événements
 */
function purgeOldEvents(req, res) {
  const days = parseInt(req.body.days) || 30;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  const query = 'DELETE FROM journal WHERE ReqTime < DATE_SUB(NOW(), INTERVAL ? DAY)';
  
  db.query(query, [days], (err, result) => {
    if (err) {
      console.error('Erreur purge journal:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    const deletedCount = result.affectedRows;
    
    // Logger l'action de purge
    const logQuery = `
      INSERT INTO journal (Type, UserLogin, ReqTime, Info)
      VALUES ('SYSTEME', ?, NOW(), ?)
    `;
    
    db.query(logQuery, [
      username,
      `Purge de ${deletedCount} événement(s) de plus de ${days} jours`
    ]);
    
    res.json({ 
      success: true, 
      message: `${deletedCount} événement(s) supprimé(s)`,
      count: deletedCount
    });
  });
}

/**
 * Générer un rapport par utilisateur (Critère 1.14)
 * Résume toutes les commandes et alarmes d'un usager depuis la mise en fonction
 */
function getUserReport(req, res) {
  const { username } = req.params;
  
  const query = `
    SELECT LogID as id, Type as type, UserLogin as utilisateur_nom, ReqTime as timestamp, Info as message
    FROM journal 
    WHERE UserLogin = ? 
    ORDER BY ReqTime DESC
  `;
  
  db.query(query, [username], (err, results) => {
    if (err) {
      console.error('Erreur rapport utilisateur:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    // Statistiques par utilisateur
    const stats = {
      total: results.length,
      commandes: results.filter(e => e.type === 'COMMANDE' || e.type === 'LOG_CMD').length,
      alarmes: results.filter(e => e.type === 'ALARME').length,
      systeme: results.filter(e => e.type === 'SYSTEME').length
    };
    
    res.json({ 
      success: true, 
      username,
      events: results,
      stats 
    });
  });
}

/**
 * Générer un rapport par plage de dates (Critère 1.14)
 * Résume toutes les commandes et alarmes pour une plage de dates
 */
function getDateRangeReport(req, res) {
  const { dateFrom, dateTo } = req.query;
  
  if (!dateFrom || !dateTo) {
    return res.status(400).json({ 
      success: false, 
      error: 'dateFrom et dateTo sont requis' 
    });
  }
  
  const query = `
    SELECT LogID as id, Type as type, UserLogin as utilisateur_nom, ReqTime as timestamp, Info as message
    FROM journal 
    WHERE DATE(ReqTime) BETWEEN ? AND ?
    ORDER BY ReqTime DESC
  `;
  
  db.query(query, [dateFrom, dateTo], (err, results) => {
    if (err) {
      console.error('Erreur rapport dates:', err);
      return res.status(500).json({ success: false, error: err.message });
    }
    
    // Statistiques par jour
    const statsByDay = {};
    results.forEach(event => {
      const day = event.timestamp.toISOString().split('T')[0];
      if (!statsByDay[day]) {
        statsByDay[day] = { total: 0, commandes: 0, alarmes: 0, systeme: 0 };
      }
      statsByDay[day].total++;
      if (event.type === 'COMMANDE' || event.type === 'LOG_CMD') statsByDay[day].commandes++;
      if (event.type === 'ALARME') statsByDay[day].alarmes++;
      if (event.type === 'SYSTEME') statsByDay[day].systeme++;
    });
    
    res.json({ 
      success: true, 
      dateFrom,
      dateTo,
      events: results,
      statsByDay,
      total: results.length
    });
  });
}

/**
 * Enregistrer un événement (utilisé par le système)
 */
function logEvent(type, severity, userId, username, title, message, metadata = {}) {
  const info = `${title} | ${message}`;
  const query = `
    INSERT INTO journal (Type, UserLogin, ReqTime, Info)
    VALUES (?, ?, NOW(), ?)
  `;
  
  db.query(query, [type, username, info], (err) => {
    if (err) {
      console.error('Erreur log événement:', err);
    }
  });
}

module.exports = {
  showJournal,
  getEvents,
  getStatistics,
  exportJournal,
  purgeOldEvents,
  getUserReport,
  getDateRangeReport,
  logEvent
};
