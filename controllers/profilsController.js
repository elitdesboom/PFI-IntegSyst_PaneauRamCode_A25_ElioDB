/**
 * @file     profilsController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.1
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour la gestion des profils avec validation
 */

const db = require('../config/database');
const { sendSuccess, sendError, sendNotFound, sendBadRequest, sendDbError } = require('../helpers/responseHelper');
const logger = require('../helpers/logger');
const validator = require('../helpers/validator');
const { ERROR_MESSAGES, SUCCESS_MESSAGES } = require('../config/constants');

/**
 * Afficher la page de gestion des profils
 */
function showProfils(req, res) {
  // Récupérer tous les utilisateurs de la base de données
  const query = 'SELECT ID, Nom, NivAcces, TxtPerm FROM paneauram ORDER BY NivAcces DESC, Nom ASC';
  
  db.query(query, (err, results) => {
    if (err) {
      return sendDbError(res, err, 'Récupération utilisateurs');
    }
    
    // Mapper les niveaux d'accès à leurs noms
    const niveauxTextes = {
      1: 'Invité',
      2: 'Opérateur',
      3: 'Contremaître',
      4: 'Administrateur'
    };
    
    // Ajouter le texte du niveau à chaque utilisateur
    const utilisateurs = results.map(user => ({
      ...user,
      niveauTexte: niveauxTextes[user.NivAcces] || 'Inconnu'
    }));
    
    res.render('pages/profils', {
      user: req.session.user,
      utilisateurs: utilisateurs
    });
  });
}

/**
 * Créer un nouvel utilisateur
 */
function createProfil(req, res) {
  const { username, password, niveau, txtperm } = req.body;
  
  // Validation avec le module validator
  const usernameValidation = validator.validateUsername(username);
  if (!usernameValidation.valid) {
    return sendBadRequest(res, usernameValidation.error);
  }
  
  const passwordValidation = validator.validatePassword(password);
  if (!passwordValidation.valid) {
    return sendBadRequest(res, passwordValidation.error);
  }
  
  const niveauValidation = validator.validateUserLevel(niveau);
  if (!niveauValidation.valid) {
    return sendBadRequest(res, niveauValidation.error);
  }
  
  const txtpermSanitized = validator.sanitizeString(txtperm || '');
  
  // Vérifier si l'utilisateur existe déjà
  const checkQuery = 'SELECT ID FROM paneauram WHERE Nom = ?';
  
  db.query(checkQuery, [usernameValidation.value], (err, results) => {
    if (err) {
      return sendDbError(res, err, 'Vérification utilisateur existant');
    }
    
    if (results.length > 0) {
      return sendBadRequest(res, ERROR_MESSAGES.DATABASE.DUPLICATE_ENTRY);
    }
    
    // Créer l'utilisateur avec valeurs validées
    const insertQuery = 'INSERT INTO paneauram (Nom, MDP, NivAcces, TxtPerm) VALUES (?, ?, ?, ?)';
    
    db.query(insertQuery, [usernameValidation.value, passwordValidation.value, niveauValidation.value, txtpermSanitized], (err, result) => {
      if (err) {
        return sendDbError(res, err, 'Création utilisateur');
      }
      
      // Logger création
      logger.logCommande(
        req.session.user.username,
        'CREATION_UTILISATEUR',
        `Nouvel utilisateur: ${usernameValidation.value} (Niveau ${niveauValidation.value})`,
        'RAM/profils/create'
      );
      
      return sendSuccess(res, { id: result.insertId }, SUCCESS_MESSAGES.USER.CREATED, 201);
    });
  });
}

/**
 * Modifier un utilisateur existant
 */
function updateProfil(req, res) {
  const { id } = req.params;
  const { username, password, niveau, txtperm } = req.body;
  
  // Validation
  if (!username || !niveau) {
    return sendBadRequest(res, 'Utilisateur et niveau sont requis');
  }
  
  // Construire la requête selon si le mot de passe est fourni ou non
  let updateQuery, params;
  
  if (password && password.trim() !== '') {
    updateQuery = 'UPDATE paneauram SET Nom = ?, MDP = ?, NivAcces = ?, TxtPerm = ? WHERE ID = ?';
    params = [username, password, niveau, txtperm || '', id];
  } else {
    updateQuery = 'UPDATE paneauram SET Nom = ?, NivAcces = ?, TxtPerm = ? WHERE ID = ?';
    params = [username, niveau, txtperm || '', id];
  }
  
  db.query(updateQuery, params, (err, result) => {
    if (err) {
      return sendDbError(res, err, 'Modification utilisateur');
    }
    
    if (result.affectedRows === 0) {
      return sendNotFound(res, 'Utilisateur introuvable');
    }
    
    // Logger modification
    logger.logCommande(
      req.session.user.username,
      'MODIFICATION_UTILISATEUR',
      `Modification: ${username} (Niveau ${niveau})`,
      'RAM/profils/update'
    );
    
    return sendSuccess(res, {}, 'Utilisateur modifié avec succès');
  });
}

/**
 * Supprimer un utilisateur
 */
function deleteProfil(req, res) {
  const { id } = req.params;
  
  // Empêcher la suppression de son propre compte
  if (parseInt(id) === req.session.user.id) {
    return sendBadRequest(res, 'Vous ne pouvez pas supprimer votre propre compte');
  }
  
  const deleteQuery = 'DELETE FROM paneauram WHERE ID = ?';
  
  db.query(deleteQuery, [id], (err, result) => {
    if (err) {
      return sendDbError(res, err, 'Suppression utilisateur');
    }
    
    if (result.affectedRows === 0) {
      return sendNotFound(res, 'Utilisateur introuvable');
    }
    
    // Logger suppression
    logger.logCommande(
      req.session.user.username,
      'SUPPRESSION_UTILISATEUR',
      `Utilisateur ID: ${id} supprimé`,
      'RAM/profils/delete'
    );
    
    return sendSuccess(res, {}, 'Utilisateur supprimé avec succès');
  });
}

module.exports = {
  showProfils,
  createProfil,
  updateProfil,
  deleteProfil
};
