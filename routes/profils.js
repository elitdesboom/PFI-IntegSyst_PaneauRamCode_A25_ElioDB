/**
 * @file     profils.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Routes pour la gestion des profils
 */

const express = require('express');
const router = express.Router();
const profilsController = require('../controllers/profilsController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/roleMiddleware');

// GET /profils - Afficher la page de gestion des profils (Admin uniquement)
router.get('/', requireAuth, requireAdmin, profilsController.showProfils);

// POST /profils/create - Créer un utilisateur (Admin uniquement)
router.post('/create', requireAuth, requireAdmin, profilsController.createProfil);

// PUT /profils/update/:id - Modifier un utilisateur (Admin uniquement)
router.put('/update/:id', requireAuth, requireAdmin, profilsController.updateProfil);

// DELETE /profils/delete/:id - Supprimer un utilisateur (Admin uniquement)
router.delete('/delete/:id', requireAuth, requireAdmin, profilsController.deleteProfil);

module.exports = router;
