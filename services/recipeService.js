/**
 * @file     recipeService.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Service gestion recettes
 * @details  Requis PFI: "Créer et exécuter des recettes basées sur les trois ingrédients"
 */

const mqttClient = require('../config/mqtt');
const db = require('../config/database');
const logger = require('../helpers/logger');

/**
 * Créer une nouvelle recette
 * @param {string} nom - Nom recette
 * @param {Object} ingredients - {ingredient1: qty, ingredient2: qty, ingredient3: qty}
 * @param {number} userId - ID utilisateur créateur
 * @param {string} username - Nom utilisateur
 */
function createRecipe(nom, ingredients, userId, username) {
  return new Promise((resolve, reject) => {
    // Validation quantités
    const ing1 = parseFloat(ingredients.ingredient1 || 0);
    const ing2 = parseFloat(ingredients.ingredient2 || 0);
    const ing3 = parseFloat(ingredients.ingredient3 || 0);
    
    if (ing1 < 0 || ing2 < 0 || ing3 < 0) {
      return reject(new Error('Quantités doivent être positives'));
    }
    
    if (ing1 === 0 && ing2 === 0 && ing3 === 0) {
      return reject(new Error('Au moins un ingrédient requis'));
    }
    
    const query = `
      INSERT INTO recettes (nom, ingredient1_qty, ingredient2_qty, ingredient3_qty, cree_par, cree_par_nom)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    db.query(query, [nom, ing1, ing2, ing3, userId, username], (err, result) => {
      if (err) {
        return reject(err);
      }
      
      // Logger création
      logger.logCommande(userId, username, `Création recette: ${nom}`, {
        recette_id: result.insertId,
        ingredient1: ing1,
        ingredient2: ing2,
        ingredient3: ing3
      });
      
      resolve({
        recetteId: result.insertId,
        nom,
        ingredient1_qty: ing1,
        ingredient2_qty: ing2,
        ingredient3_qty: ing3
      });
    });
  });
}

/**
 * Exécuter une recette
 * @param {number} recetteId - ID recette
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 */
function executeRecipe(recetteId, userId, username) {
  return new Promise((resolve, reject) => {
    // Récupérer recette
    const query = 'SELECT * FROM recettes WHERE id = ?';
    
    db.query(query, [recetteId], (err, results) => {
      if (err) {
        return reject(err);
      }
      
      if (results.length === 0) {
        return reject(new Error('Recette introuvable'));
      }
      
      const recette = results[0];
      
      // Construire séquence MQTT pour mélangeur
      const sequence = {
        recette_id: recetteId,
        nom: recette.nom,
        etapes: []
      };
      
      // Ajou ter ingrédient 1
      if (recette.ingredient1_qty > 0) {
        sequence.etapes.push({
          type: 'DOSAGE',
          ingredient: 1,
          quantite: recette.ingredient1_qty,
          unite: 'g'
        });
      }
      
      // Ajouter ingrédient 2
      if (recette.ingredient2_qty > 0) {
        sequence.etapes.push({
          type: 'DOSAGE',
          ingredient: 2,
          quantite: recette.ingredient2_qty,
          unite: 'g'
        });
      }
      
      // Ajouter ingrédient 3
      if (recette.ingredient3_qty > 0) {
        sequence.etapes.push({
          type: 'DOSAGE',
          ingredient: 3,
          quantite: recette.ingredient3_qty,
          unite: 'g'
        });
      }
      
      // Ajouter étape mélange
      sequence.etapes.push({
        type: 'MELANGE',
        vitesse: 50,
        duree: 30
      });
      
      // Publier commande MQTT au mélangeur (Annexe I - ligne 274)
      // Format: 3 entiers séparés par "-" (en grammes)
      const ing1 = Math.round(recette.ingredient1_qty);
      const ing2 = Math.round(recette.ingredient2_qty);
      const ing3 = Math.round(recette.ingredient3_qty);
      const topic = 'RAM/melangeur/cmd/recette';
      const payload = `${ing1}-${ing2}-${ing3}`;
      
      mqttClient.publish(topic, payload, { qos: 1 }, (err) => {
        if (err) {
          return reject(err);
        }
        
        // Envoyer GO pour démarrer recette (Annexe I - ligne 275)
        const topicGo = 'RAM/melangeur/cmd/recetteGo';
        mqttClient.publish(topicGo, 'go', { qos: 1 }, (err2) => {
          if (err2) {
            return reject(err2);
          }
          
          // Logger exécution
          logger.logCommande(userId, username, `Exécution recette: ${recette.nom}`, {
            recette_id: recetteId,
            ingredients: payload,
            total_poids: ing1 + ing2 + ing3
          });
          
          // Mettre à jour dernière exécution
          const updateQuery = 'UPDATE recettes SET derniere_execution = NOW(), executions = executions + 1 WHERE id = ?';
          db.query(updateQuery, [recetteId]);
          
          resolve({
            success: true,
            recette: recette.nom,
            ingredients: payload,
            etapes_count: sequence.etapes.length,
            status: 'EN_COURS'
          });
        });
      });
    });
  });
}

/**
 * Lister toutes les recettes
 */
function listRecipes() {
  return new Promise((resolve, reject) => {
    const query = 'SELECT * FROM recettes ORDER BY cree_le DESC';
    
    db.query(query, (err, results) => {
      if (err) {
        return reject(err);
      }
      resolve(results);
    });
  });
}

/**
 * Supprimer une recette
 * @param {number} recetteId - ID recette
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 */
function deleteRecipe(recetteId, userId, username) {
  return new Promise((resolve, reject) => {
    // Vérifier recette existe
    const selectQuery = 'SELECT nom FROM recettes WHERE id = ?';
    
    db.query(selectQuery, [recetteId], (err, results) => {
      if (err) {
        return reject(err);
      }
      
      if (results.length === 0) {
        return reject(new Error('Recette introuvable'));
      }
      
      const nom = results[0].nom;
      
      // Supprimer
      const deleteQuery = 'DELETE FROM recettes WHERE id = ?';
      
      db.query(deleteQuery, [recetteId], (err) => {
        if (err) {
          return reject(err);
        }
        
        // Logger suppression
        logger.logCommande(userId, username, `Suppression recette: ${nom}`, {
          recette_id: recetteId
        });
        
        // Réorganiser les IDs pour éviter les trous
        const reorderQuery = `
          SET @count = 0;
          UPDATE recettes SET id = @count:= @count + 1 ORDER BY id;
          ALTER TABLE recettes AUTO_INCREMENT = 1;
        `;
        
        db.query(reorderQuery, (reorderErr) => {
          // Ignorer l'erreur de réorganisation, pas critique
          if (reorderErr) {
            console.warn('Avertissement réorganisation IDs:', reorderErr.message);
          }
          resolve({ success: true });
        });
      });
    });
  });
}

module.exports = {
  createRecipe,
  executeRecipe,
  listRecipes,
  deleteRecipe
};
