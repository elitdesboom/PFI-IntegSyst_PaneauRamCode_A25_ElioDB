/**
 * @file     roleMiddleware.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Middleware pour vérifier les niveaux d'accès
 * @details  Niveaux: 1=Invité, 2=Opérateur, 3=Contremaître, 4=Administrateur
 */

/**
 * Vérifie si l'utilisateur a le niveau d'accès minimum requis
 * Redirige vers le terminal approprié si niveau insuffisant
 * @param {number} minLevel - Niveau minimum requis (1-4)
 * @returns {Function} Middleware Express
 */
function requireLevel(minLevel) {
  return function(req, res, next) {
    if (!req.session.user || !req.session.user.id) {
      return res.redirect('/login');
    }
    
    const userLevel = req.session.user.niveau || 1;
    
    if (userLevel < minLevel) {
      // Rediriger vers le terminal approprié au lieu d'afficher une page 403
      const redirectRoutes = {
        1: '/terminal/invite',
        2: '/terminal/operateur',
        3: '/terminal/contremaitre',
        4: '/terminal/admin'
      };
      return res.redirect(redirectRoutes[userLevel] || '/dashboard');
    }
    
    next();
  };
}

/**
 * Vérifie si l'utilisateur a le niveau d'accès minimum requis pour les API
 * Retourne une erreur JSON au lieu de rediriger
 * @param {number} minLevel - Niveau minimum requis (1-4)
 * @returns {Function} Middleware Express
 */
function requireLevelAPI(minLevel) {
  return function(req, res, next) {
    if (!req.session.user || !req.session.user.id) {
      return res.status(401).json({ 
        success: false, 
        error: 'Non authentifie' 
      });
    }
    
    const userLevel = req.session.user.niveau || 1;
    
    if (userLevel < minLevel) {
      return res.status(403).json({ 
        success: false, 
        error: `Acces refuse. Niveau ${minLevel}+ requis.` 
      });
    }
    
    next();
  };
}

/**
 * Vérifie si l'utilisateur est Opérateur ou supérieur (niveau 2+)
 */
function requireOperateur(req, res, next) {
  return requireLevel(2)(req, res, next);
}

/**
 * Vérifie si l'utilisateur est Contremaître ou supérieur (niveau 3+)
 */
function requireContremaitre(req, res, next) {
  return requireLevel(3)(req, res, next);
}

/**
 * Vérifie si l'utilisateur est Administrateur (niveau 4)
 */
function requireAdmin(req, res, next) {
  return requireLevel(4)(req, res, next);
}

/**
 * Ajoute les permissions de l'utilisateur aux données de la requête
 */
function addPermissions(req, res, next) {
  if (req.session.user) {
    const niveau = req.session.user.niveau || 1;
    
    req.permissions = {
      consultation: true,                // Tous niveaux
      commandes: niveau >= 2,            // Opérateur+
      camera: niveau >= 2,               // Opérateur+

      reglages: niveau >= 3,             // Contremaître+
      journal: niveau >= 4,              // Administrateur uniquement
      profils: niveau >= 4               // Administrateur uniquement
    };
  }
  
  next();
}

module.exports = {
  requireLevel,
  requireLevelAPI,
  requireOperateur,
  requireContremaitre,
  requireAdmin,
  addPermissions
};
