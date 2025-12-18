/**
 * @file     index.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Routes principales consolidées
 * @details  Regroupe auth, dashboard, mentions légales et page 404
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const dashboardController = require('../controllers/dashboardController');
const reglagesController = require('../controllers/reglagesController');
const journalController = require('../controllers/journalController');
const { requireAuth, requireGuest } = require('../middleware/authMiddleware');
const { requireContremaitre, requireAdmin } = require('../middleware/roleMiddleware');

// ========================================================================
// ROUTES D'AUTHENTIFICATION
// ========================================================================

// GET /login - Afficher page de connexion
router.get('/login', requireGuest, authController.showLogin);

// POST /login - Traiter la connexion
router.post('/login', authController.processLogin);

// POST /logout - Déconnexion
router.post('/logout', authController.logout);

// GET /logout - Déconnexion (pour compatibilité)
router.get('/logout', authController.logout);

// ========================================================================
// ROUTES DASHBOARD
// ========================================================================

// GET /dashboard - Tableau de bord principal
router.get('/dashboard', requireAuth, dashboardController.showDashboard);

// GET /monitoring - Page de monitoring temps reel (Criteres 1.1, 1.2, 1.3, 1.4)
router.get('/monitoring', requireAuth, (req, res) => {
  res.render('pages/monitoring', { user: req.session.user });
});

// ========================================================================
// ROUTES REGLAGES SYSTEME (Niveau 3+ - Regroupement optimisé)
// ========================================================================
const reglagesRoutes = express.Router();
reglagesRoutes.use(requireAuth, requireContremaitre);

reglagesRoutes.get('/', reglagesController.showReglages);
reglagesRoutes.post('/pressure', reglagesController.savePressureThresholds);
reglagesRoutes.post('/temperature', reglagesController.saveTempThresholds);
reglagesRoutes.post('/level', reglagesController.saveLevelThresholds);
reglagesRoutes.post('/network', reglagesController.saveNetworkSettings);
reglagesRoutes.post('/calibration', reglagesController.startCalibration);
reglagesRoutes.get('/calibration/history', reglagesController.getCalibrationHistory);
reglagesRoutes.get('/test-raspi', reglagesController.testRaspiConnection);

router.use('/reglages', reglagesRoutes);

// ========================================================================
// ROUTES JOURNAL D'ÉVÉNEMENTS (Niveau 4 - Regroupement optimisé)
// ========================================================================
const journalRoutes = express.Router();
journalRoutes.use(requireAuth, requireAdmin);

journalRoutes.get('/', journalController.showJournal);
journalRoutes.get('/events', journalController.getEvents);
journalRoutes.get('/export/:format', journalController.exportJournal);
journalRoutes.post('/purge', journalController.purgeOldEvents);
journalRoutes.get('/statistics', journalController.getStatistics);
// Critère 1.14 - Rapports par utilisateur et par date
journalRoutes.get('/rapport/utilisateur/:username', journalController.getUserReport);
journalRoutes.get('/rapport/dates', journalController.getDateRangeReport);

router.use('/journal', journalRoutes);

// ========================================================================
// ROUTES MENTIONS LÉGALES
// ========================================================================

// GET /mentionslegales - Page de mentions légales
router.get('/mentionslegales', (req, res) => {
    res.render('pages/mentionslegales', { title: 'Mentions Legales' });
});

module.exports = router;
