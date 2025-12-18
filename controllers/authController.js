/**
 * @file     authController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.1
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour l'authentification avec validation
 */

const db = require('../config/database');
const logger = require('../helpers/logger');
const validator = require('../helpers/validator');
const { ERROR_MESSAGES, SUCCESS_MESSAGES } = require('../config/constants');

/**
 * Afficher la page de connexion
 */
function showLogin(req, res) {
  // Gérer les messages d'erreur spécifiques
  let error = null;
  if (req.query.error === 'timeout') {
    error = 'Session expiree pour cause d\'inactivite (30 minutes).';
  }
  
  res.render('pages/login', { error });
}

/**
 * Traiter la connexion (authentification)
 */
function processLogin(req, res) {
  const { username, password } = req.body;
  
  // Validation avec le module validator
  const usernameValidation = validator.validateUsername(username);
  if (!usernameValidation.valid) {
    return res.render('pages/login', { error: usernameValidation.error });
  }
  
  const passwordValidation = validator.validatePassword(password);
  if (!passwordValidation.valid) {
    return res.render('pages/login', { error: passwordValidation.error });
  }
  
  // Requête SQL sécurisée avec paramètres
  const query = 'SELECT * FROM paneauram WHERE Nom = ? AND MDP = ?';
  
  db.query(query, [usernameValidation.value, passwordValidation.value], (err, results) => {
    if (err) {
      console.error('Erreur SQL lors de l\'authentification:', err);
      return res.render('pages/login', { 
        error: ERROR_MESSAGES.DATABASE.QUERY_ERROR
      });
    }
    
    // Vérifier si un utilisateur existe
    if (results.length === 0) {
      // Logger échec connexion (tentative échouée)
      console.log(`Tentative de connexion echouee: ${usernameValidation.value}`);
      
      return res.render('pages/login', { 
        error: ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS
      });
    }
    
    // Utilisateur trouvé - créer la session
    const user = results[0];
    req.session.user = {
      id: user.ID,
      username: user.Nom,
      niveau: user.NivAcces || 1,
      permission: user.TxtPerm || 'Session utilisateur'
    };
    
    // Initialiser l'activité de la session
    req.session.lastActivity = Date.now();
    
    // Logger connexion réussie (conforme annexe I: LOG_CMD)
    logger.logCommande(
      user.Nom,
      'CONNEXION',
      `Niveau ${user.NivAcces}`,
      'RAM/auth/connexion'
    );
    
    console.log(`${SUCCESS_MESSAGES.AUTH.LOGIN}: ${user.Nom} (Niveau ${user.NivAcces})`);
    
    // Redirection vers le tableau de bord
    res.redirect('/dashboard');
  });
}

/**
 * Déconnexion de l'utilisateur
 */
function logout(req, res) {
  const username = req.session.user ? req.session.user.username : 'Utilisateur inconnu';
  const userId = req.session.user ? req.session.user.id : 0;
  
  // Logger déconnexion
  if (req.session.user) {
    logger.logCommande(
      username,
      'DECONNEXION',
      `Fin de session`,
      'RAM/auth/deconnexion'
    );
  }
  
  // Détruire la session
  req.session = null;
  
  console.log(`Deconnexion: ${username}`);
  
  res.redirect('/login');
}

module.exports = {
  showLogin,
  processLogin,
  logout
};
