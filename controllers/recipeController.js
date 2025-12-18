/**
 * @file     recipeController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.1
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur recettes avec validation
 */

const recipeService = require('../services/recipeService');
const { sendSuccess, sendError, sendNotFound, sendBadRequest } = require('../helpers/responseHelper');
const validator = require('../helpers/validator');
const { ERROR_MESSAGES, SUCCESS_MESSAGES } = require('../config/constants');

/**
 * Afficher page gestion recettes
 */
function showRecipes(req, res) {
  res.render('pages/recettes', { user: req.session.user });
}

/**
 * Créer recette (API)
 */
async function createRecipe(req, res) {
  const { nom, ingredient1_qty, ingredient2_qty, ingredient3_qty } = req.body;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  // Validation nom de recette
  const nomValidation = validator.validateRecipeName(nom);
  if (!nomValidation.valid) {
    return sendBadRequest(res, nomValidation.error);
  }
  
  // Validation ingrédients
  const ingredientsValidation = validator.validateRecipeIngredients({
    ingredient1: ingredient1_qty,
    ingredient2: ingredient2_qty,
    ingredient3: ingredient3_qty
  });
  
  if (!ingredientsValidation.valid) {
    return sendBadRequest(res, ingredientsValidation.error);
  }
  
  try {
    const recette = await recipeService.createRecipe(
      nomValidation.value,
      ingredientsValidation.values,
      userId,
      username
    );
    
    return sendSuccess(res, recette, SUCCESS_MESSAGES.RECIPE.CREATED, 201);
  } catch (err) {
    return sendError(res, err, 'Erreur création recette');
  }
}

/**
 * Exécuter recette (API)
 */
async function executeRecipe(req, res) {
  const recetteId = req.params.id;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  try {
    const result = await recipeService.executeRecipe(recetteId, userId, username);
    return sendSuccess(res, result, 'Recette en cours d\'exécution');
  } catch (err) {
    return sendError(res, err, 'Erreur exécution recette');
  }
}

/**
 * Lister recettes (API)
 */
async function listRecipes(req, res) {
  try {
    const recettes = await recipeService.listRecipes();
    return sendSuccess(res, { recettes });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération recettes');
  }
}

/**
 * Supprimer recette (API)
 */
async function deleteRecipe(req, res) {
  const recetteId = req.params.id;
  const userId = req.session.user.id;
  const username = req.session.user.username;
  
  try {
    await recipeService.deleteRecipe(recetteId, userId, username);
    return sendSuccess(res, {}, 'Recette supprimée avec succès');
  } catch (err) {
    return sendError(res, err, 'Erreur suppression recette');
  }
}

module.exports = {
  showRecipes,
  createRecipe,
  executeRecipe,
  listRecipes,
  deleteRecipe
};
