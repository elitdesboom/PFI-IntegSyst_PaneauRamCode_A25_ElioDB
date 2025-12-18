/**
 * @file     mqttCommandHelper.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     17/12/2025
 * @brief    PFI - Helper pour validation et gestion commandes MQTT
 */

const { sendBadRequest } = require('./responseHelper');

/**
 * Valide un état on/off
 * @param {string} state - État à valider
 * @returns {boolean} - true si valide
 */
function isValidOnOffState(state) {
  return ['on', 'off'].includes(state);
}

/**
 * Valide un état on/off et retourne erreur si invalide
 * @param {string} state - État à valider
 * @param {Object} res - Objet response Express
 * @returns {boolean} - true si valide, sinon envoie erreur 400
 */
function validateOnOffState(state, res) {
  if (!isValidOnOffState(state)) {
    sendBadRequest(res, 'État doit être "on" ou "off"');
    return false;
  }
  return true;
}

/**
 * Valide un pourcentage (0-100)
 * @param {any} value - Valeur à valider
 * @returns {Object} - {valid: boolean, value: number}
 */
function validatePercentage(value) {
  const num = parseInt(value);
  if (isNaN(num) || num < 0 || num > 100) {
    return { valid: false, value: null };
  }
  return { valid: true, value: num };
}

/**
 * Valide un pourcentage et retourne erreur si invalide
 * @param {any} value - Valeur à valider
 * @param {Object} res - Objet response Express
 * @returns {number|null} - Valeur si valide, null sinon (avec erreur 400 envoyée)
 */
function validatePercentageWithError(value, res) {
  const result = validatePercentage(value);
  if (!result.valid) {
    sendBadRequest(res, 'Pourcentage doit être entre 0 et 100');
    return null;
  }
  return result.value;
}

/**
 * Valide un nom de moteur du mélangeur
 * @param {string} moteur - Nom du moteur (motA, motB, motC)
 * @returns {boolean}
 */
function isValidMoteur(moteur) {
  return ['motA', 'motB', 'motC'].includes(moteur);
}

/**
 * Valide un nom de valve
 * @param {string} valveName - Nom de la valve
 * @returns {Object} - {valid: boolean, isProportional: boolean}
 */
function validateValveName(valveName) {
  const validValves = ['ValveGB', 'ValvePB', 'ValveEC', 'ValveEF', 'ValveEEC', 'ValveEEF'];
  const proportionalValves = ['ValveGB', 'ValvePB', 'ValveEC', 'ValveEF'];
  
  if (!validValves.includes(valveName)) {
    return { valid: false, isProportional: false };
  }
  
  return { 
    valid: true, 
    isProportional: proportionalValves.includes(valveName)
  };
}

module.exports = {
  isValidOnOffState,
  validateOnOffState,
  validatePercentage,
  validatePercentageWithError,
  isValidMoteur,
  validateValveName
};
