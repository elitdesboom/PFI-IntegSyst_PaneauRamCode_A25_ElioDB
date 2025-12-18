/**
 * @file     reports.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Routes pour la génération de rapports d'activité utilisateurs
 * @details  Accès Niveau 3+ (Contremaître)
 */

const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reportsController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireContremaitre } = require('../middleware/roleMiddleware');

// Middleware: Auth + Niveau 3+
router.use(requireAuth, requireContremaitre);

// GET /rapports - Page génération rapports
router.get('/', reportsController.showReports);

module.exports = router;
