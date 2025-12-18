/**
 * @file     authMiddleware.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Middleware pour vérifier l'authentification
 */

/**
 * Vérifie si l'utilisateur est authentifié
 * Redirige vers /login si non authentifié
 */
function requireAuth(req, res, next) {
  if (!req.session.user || !req.session.user.id) {
    return res.redirect('/login');
  }
  next();
}

/**
 * Vérifie si l'utilisateur est authentifié pour les requêtes API
 * Retourne une erreur JSON au lieu de rediriger
 */
function requireAuthAPI(req, res, next) {
  if (!req.session.user || !req.session.user.id) {
    return res.status(401).json({ 
      success: false, 
      error: 'Non authentifie. Veuillez vous reconnecter.' 
    });
  }
  next();
}

/**
 * Vérifie si l'utilisateur est déjà connecté
 * Redirige vers /dashboard si déjà authentifié
 */
function requireGuest(req, res, next) {
  if (req.session.user && req.session.user.id) {
    return res.redirect('/dashboard');
  }
  next();
}

/**
 * Middleware pour vérifier l'inactivité de la session
 * Déconnecte automatiquement après 30 minutes d'inactivité
 */
function checkSessionTimeout(req, res, next) {
  const TIMEOUT = 30 * 60 * 1000; // 30 minutes
  const now = Date.now();
  
  if (req.session.user && req.session.user.id) {
    // Initialiser lastActivity si elle n'existe pas
    if (!req.session.lastActivity) {
      req.session.lastActivity = now;
    }
    
    if (now - req.session.lastActivity > TIMEOUT) {
      // Session expirée
      req.session = null;
      
      // Si c'est une requête API, retourner JSON
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({ 
          success: false, 
          error: 'Session expiree. Veuillez vous reconnecter.' 
        });
      }
      
      // Sinon, rediriger vers login
      return res.redirect('/login?error=timeout');
    }
    // Mise à jour de l'activité
    req.session.lastActivity = now;
  }
  
  next();
}

module.exports = {
  requireAuth,
  requireAuthAPI,
  requireGuest,
  checkSessionTimeout
};
