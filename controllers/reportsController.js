/**
 * @file     reportsController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Contrôleur pour la génération de rapports d'activité utilisateurs
 * @details  Satisfait PFI: "Produire des rapports d'activité des utilisateurs et faire le tri"
 *           - Type 1: Rapport par plage de dates
 *           - Type 2: Rapport par utilisateur spécifique
 */

const reportsService = require('../services/reportsService');
const { sendSuccess, sendError, sendBadRequest, sendNotFound } = require('../helpers/responseHelper');

/**
 * Afficher la page de génération de rapports
 * @route GET /rapports
 * @access Niveau 3+ (Contremaître)
 */
function showReports(req, res) {
  res.render('pages/rapports', {
    user: req.session.user
  });
}

/**
 * Générer un rapport par plage de dates (Type 1)
 * @route POST /api/reports/date-range
 * @access Niveau 3+ (Contremaître)
 */
async function generateDateRangeReport(req, res) {
  try {
    const { dateDebut, dateFin, typeFiltre } = req.body;

    // Validation
    if (!dateDebut || !dateFin) {
      return sendBadRequest(res, 'Date début et date fin requises');
    }

    const dateDebutObj = new Date(dateDebut);
    const dateFinObj = new Date(dateFin);

    if (dateDebutObj > dateFinObj) {
      return sendBadRequest(res, 'Date début doit être antérieure à date fin');
    }

    const rapport = await reportsService.generateDateRangeReport(dateDebut, dateFin, typeFiltre || 'all');
    sendSuccess(res, 'Rapport généré avec succès', { rapport });
  } catch (err) {
    console.error('[reportsController] Erreur generateDateRangeReport:', err);
    sendError(res, 'Erreur lors de la génération du rapport', err);
  }
}

/**
 * Générer un rapport par utilisateur (Type 2)
 * @route GET /api/reports/user/:userId
 * @access Niveau 3+ (Contremaître)
 */
async function generateUserReport(req, res) {
  try {
    const userId = parseInt(req.params.userId);

    if (!userId || isNaN(userId)) {
      return sendBadRequest(res, 'ID utilisateur invalide');
    }

    const rapport = await reportsService.generateUserReport(userId);
    
    if (!rapport.utilisateur) {
      return sendNotFound(res, 'Utilisateur introuvable');
    }

    sendSuccess(res, 'Rapport généré avec succès', { rapport });
  } catch (err) {
    console.error('[reportsController] Erreur generateUserReport:', err);
    sendError(res, 'Erreur lors de la génération du rapport', err);
  }
}

/**
 * Exporter un rapport en CSV
 * @route POST /api/reports/export
 * @access Niveau 3+ (Contremaître)
 */
async function exportReport(req, res) {
  try {
    const { data, type } = req.body;

    if (!data || !type) {
      return sendBadRequest(res, 'Données et type requis pour export');
    }

    const csv = reportsService.exportToCSV(data, type);

    // Envoyer fichier CSV
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="rapport_${type}_${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    console.error('[reportsController] Erreur exportReport:', err);
    sendError(res, 'Erreur lors de l\'export CSV', err);
  }
}

module.exports = {
  showReports,
  generateDateRangeReport,
  generateUserReport,
  exportReport
};
