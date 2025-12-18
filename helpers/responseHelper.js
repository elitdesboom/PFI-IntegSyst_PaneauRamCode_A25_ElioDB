/**
 * @file     responseHelper.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Helper pour réponses HTTP standardisées
 * @details  Élimine duplication de code dans les controllers
 */

/**
 * Envoie une réponse JSON de succès
 * @param {Object} res - Objet response Express
 * @param {Object|Array} data - Données à retourner
 * @param {string} message - Message optionnel
 * @param {number} statusCode - Code HTTP (défaut: 200)
 */
function sendSuccess(res, data = {}, message = null, statusCode = 200) {
  const response = { success: true };
  
  if (message) response.message = message;
  
  // Si data est un objet avec des propriétés, on les ajoute
  if (typeof data === 'object' && !Array.isArray(data)) {
    Object.assign(response, data);
  } else {
    response.data = data;
  }
  
  return res.status(statusCode).json(response);
}

/**
 * Envoie une réponse JSON d'erreur serveur (500)
 * @param {Object} res - Objet response Express
 * @param {Error|string} error - Erreur ou message d'erreur
 * @param {string} customMessage - Message personnalisé optionnel
 */
function sendError(res, error, customMessage = null) {
  const errorMessage = customMessage || (error.message || error);
  
  console.error('Erreur serveur:', errorMessage);
  
  return res.status(500).json({
    success: false,
    error: errorMessage
  });
}

/**
 * Envoie une réponse JSON pour ressource introuvable (404)
 * @param {Object} res - Objet response Express
 * @param {string} message - Message d'erreur
 */
function sendNotFound(res, message = 'Ressource introuvable') {
  return res.status(404).json({
    success: false,
    error: message
  });
}

/**
 * Envoie une réponse JSON pour requête invalide (400)
 * @param {Object} res - Objet response Express
 * @param {string} message - Message d'erreur
 * @param {Object} details - Détails optionnels de l'erreur
 */
function sendBadRequest(res, message = 'Requête invalide', details = null) {
  const response = {
    success: false,
    error: message
  };
  
  if (details) response.details = details;
  
  return res.status(400).json(response);
}

/**
 * Envoie une réponse JSON pour accès refusé (403)
 * @param {Object} res - Objet response Express
 * @param {string} message - Message d'erreur
 */
function sendForbidden(res, message = 'Accès refusé') {
  return res.status(403).json({
    success: false,
    error: message
  });
}

/**
 * Envoie une réponse JSON pour non authentifié (401)
 * @param {Object} res - Objet response Express
 * @param {string} message - Message d'erreur
 */
function sendUnauthorized(res, message = 'Non authentifié') {
  return res.status(401).json({
    success: false,
    error: message
  });
}

/**
 * Wrapper pour gestion d'erreur de base de données
 * @param {Object} res - Objet response Express
 * @param {Error} err - Erreur de DB
 * @param {string} context - Contexte de l'erreur
 */
function sendDbError(res, err, context = 'Opération') {
  console.error(`Erreur DB (${context}):`, err.message);
  return res.status(500).json({
    success: false,
    error: `${context} échoué(e)`
  });
}

module.exports = {
  sendSuccess,
  sendError,
  sendNotFound,
  sendBadRequest,
  sendForbidden,
  sendUnauthorized,
  sendDbError
};
