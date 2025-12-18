/**
 * @file     terminals.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  3.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Routes pour les terminaux (refactorisées)
 * @details  Niveaux: 1=Invité, 2=Opérateur, 3=Contremaître, 4=Admin
 */

const express = require('express');
const router = express.Router();
const terminalController = require('../controllers/terminalController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireOperateur, requireContremaitre, requireAdmin } = require('../middleware/roleMiddleware');

// GET /terminal/invite - Terminal INVITÉ (Niveau 1 - Consultation uniquement)
router.get('/invite', requireAuth, terminalController.showTerminalInvite);

// GET /terminal/operateur - Terminal OPÉRATEUR (Niveau 2+ - Commandes + Caméra)
router.get('/operateur', requireAuth, requireOperateur, terminalController.showTerminalOperateur);

// GET /terminal/contremaitre - Terminal CONTREMAÎTRE (Niveau 3+ - + Réglages)
router.get('/contremaitre', requireAuth, requireContremaitre, terminalController.showTerminalContremaitre);

// GET /terminal/admin - Terminal ADMINISTRATEUR (Niveau 4 - Accès complet)
router.get('/admin', requireAuth, requireAdmin, terminalController.showTerminalAdmin);

// GET /terminal - Terminal générique (redirection selon le niveau)
router.get('/', requireAuth, terminalController.redirectToTerminal);

module.exports = router;
