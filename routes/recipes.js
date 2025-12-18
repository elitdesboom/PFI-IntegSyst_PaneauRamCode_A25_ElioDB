/**
 * @file     recipes.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Routes pour gestion recettes
 */

const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireOperateur } = require('../middleware/roleMiddleware');

// GET /recettes - Afficher page gestion recettes (Niveau 2+)
router.get('/', requireAuth, requireOperateur, recipeController.showRecipes);

// POST /recettes/create - Créer recette (Niveau 2+)
router.post('/create', requireAuth, requireOperateur, recipeController.createRecipe);

// GET /recettes/list - Lister recettes (API, Niveau 2+)
router.get('/list', requireAuth, requireOperateur, recipeController.listRecipes);

// POST /recettes/execute/:id - Exécuter recette (Niveau 2+)
router.post('/execute/:id', requireAuth, requireOperateur, recipeController.executeRecipe);

// DELETE /recettes/delete/:id - Supprimer recette (Niveau 2+)
router.delete('/delete/:id', requireAuth, requireOperateur, recipeController.deleteRecipe);

module.exports = router;
