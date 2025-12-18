/**
 * @file     validator.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Module de validation et sanitization
 * @details  Validation avancée des entrées pour sécurité et intégrité
 */

/**
 * Sanitize string pour prévenir XSS
 * @param {string} input - Chaîne à nettoyer
 * @returns {string} - Chaîne sécurisée
 */
function sanitizeString(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
}

/**
 * Valider et parser entier
 * @param {any} value - Valeur à valider
 * @param {number} min - Valeur minimale
 * @param {number} max - Valeur maximale
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateInteger(value, min = -Infinity, max = Infinity) {
  const parsed = parseInt(value);
  
  if (isNaN(parsed)) {
    return { valid: false, value: null, error: 'Valeur numérique invalide' };
  }
  
  if (parsed < min) {
    return { valid: false, value: null, error: `Valeur minimale: ${min}` };
  }
  
  if (parsed > max) {
    return { valid: false, value: null, error: `Valeur maximale: ${max}` };
  }
  
  return { valid: true, value: parsed, error: null };
}

/**
 * Valider et parser nombre décimal
 * @param {any} value - Valeur à valider
 * @param {number} min - Valeur minimale
 * @param {number} max - Valeur maximale
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateFloat(value, min = -Infinity, max = Infinity) {
  const parsed = parseFloat(value);
  
  if (isNaN(parsed)) {
    return { valid: false, value: null, error: 'Valeur numérique invalide' };
  }
  
  if (parsed < min) {
    return { valid: false, value: null, error: `Valeur minimale: ${min}` };
  }
  
  if (parsed > max) {
    return { valid: false, value: null, error: `Valeur maximale: ${max}` };
  }
  
  return { valid: true, value: parsed, error: null };
}

/**
 * Valider ID de valve (1-4)
 * @param {any} valveId - ID de la valve
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateValveId(valveId) {
  return validateInteger(valveId, 1, 4);
}

/**
 * Valider ID de pompe (1-2)
 * @param {any} pumpId - ID de la pompe
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validatePumpId(pumpId) {
  return validateInteger(pumpId, 1, 2);
}

/**
 * Valider pourcentage (0-100)
 * @param {any} percentage - Pourcentage
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validatePercentage(percentage) {
  return validateInteger(percentage, 0, 100);
}

/**
 * Valider température (-50 à 150°C)
 * @param {any} temp - Température
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateTemperature(temp) {
  return validateFloat(temp, -50, 150);
}

/**
 * Valider pression (0 à 200 bar)
 * @param {any} pressure - Pression
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validatePressure(pressure) {
  return validateFloat(pressure, 0, 200);
}

/**
 * Valider niveau de liquide (0-100%)
 * @param {any} level - Niveau
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateLevel(level) {
  return validateInteger(level, 0, 100);
}

/**
 * Valider débit (0 à 200 L/min)
 * @param {any} flow - Débit
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateFlow(flow) {
  return validateFloat(flow, 0, 200);
}

/**
 * Valider niveau utilisateur (1-4)
 * @param {any} niveau - Niveau
 * @returns {Object} - {valid: boolean, value: number, error: string}
 */
function validateUserLevel(niveau) {
  return validateInteger(niveau, 1, 4);
}

/**
 * Valider username (alphanumerique + underscore, 3-20 chars)
 * @param {string} username - Nom d'utilisateur
 * @returns {Object} - {valid: boolean, value: string, error: string}
 */
function validateUsername(username) {
  if (typeof username !== 'string') {
    return { valid: false, value: null, error: 'Username doit être une chaîne' };
  }
  
  const sanitized = sanitizeString(username);
  
  if (sanitized.length < 3) {
    return { valid: false, value: null, error: 'Username minimum 3 caractères' };
  }
  
  if (sanitized.length > 20) {
    return { valid: false, value: null, error: 'Username maximum 20 caractères' };
  }
  
  if (!/^[a-zA-Z0-9_]+$/.test(sanitized)) {
    return { valid: false, value: null, error: 'Username: lettres, chiffres et underscore uniquement' };
  }
  
  return { valid: true, value: sanitized, error: null };
}

/**
 * Valider password (minimum 3 chars pour le projet)
 * @param {string} password - Mot de passe
 * @returns {Object} - {valid: boolean, value: string, error: string}
 */
function validatePassword(password) {
  if (typeof password !== 'string') {
    return { valid: false, value: null, error: 'Password doit être une chaîne' };
  }
  
  if (password.length < 3) {
    return { valid: false, value: null, error: 'Password minimum 3 caractères' };
  }
  
  return { valid: true, value: password, error: null };
}

/**
 * Valider date format YYYY-MM-DD
 * @param {string} dateStr - Date string
 * @returns {Object} - {valid: boolean, value: Date, error: string}
 */
function validateDate(dateStr) {
  if (typeof dateStr !== 'string') {
    return { valid: false, value: null, error: 'Date doit être une chaîne' };
  }
  
  const date = new Date(dateStr);
  
  if (isNaN(date.getTime())) {
    return { valid: false, value: null, error: 'Format de date invalide' };
  }
  
  return { valid: true, value: date, error: null };
}

/**
 * Valider plage de dates
 * @param {string} dateDebut - Date début
 * @param {string} dateFin - Date fin
 * @returns {Object} - {valid: boolean, dateDebut: Date, dateFin: Date, error: string}
 */
function validateDateRange(dateDebut, dateFin) {
  const validDebut = validateDate(dateDebut);
  if (!validDebut.valid) {
    return { valid: false, dateDebut: null, dateFin: null, error: 'Date début invalide: ' + validDebut.error };
  }
  
  const validFin = validateDate(dateFin);
  if (!validFin.valid) {
    return { valid: false, dateDebut: null, dateFin: null, error: 'Date fin invalide: ' + validFin.error };
  }
  
  if (validDebut.value > validFin.value) {
    return { valid: false, dateDebut: null, dateFin: null, error: 'Date début doit être antérieure à date fin' };
  }
  
  return { valid: true, dateDebut: validDebut.value, dateFin: validFin.value, error: null };
}

/**
 * Valider nom de recette (3-50 chars)
 * @param {string} nom - Nom de recette
 * @returns {Object} - {valid: boolean, value: string, error: string}
 */
function validateRecipeName(nom) {
  if (typeof nom !== 'string') {
    return { valid: false, value: null, error: 'Nom doit être une chaîne' };
  }
  
  const sanitized = sanitizeString(nom);
  
  if (sanitized.length < 3) {
    return { valid: false, value: null, error: 'Nom minimum 3 caractères' };
  }
  
  if (sanitized.length > 50) {
    return { valid: false, value: null, error: 'Nom maximum 50 caractères' };
  }
  
  return { valid: true, value: sanitized, error: null };
}

/**
 * Valider quantités ingrédients recette
 * @param {Object} ingredients - {ingredient1, ingredient2, ingredient3}
 * @returns {Object} - {valid: boolean, values: Object, error: string}
 */
function validateRecipeIngredients(ingredients) {
  if (!ingredients || typeof ingredients !== 'object') {
    return { valid: false, values: null, error: 'Ingrédients requis' };
  }
  
  const ing1 = validateFloat(ingredients.ingredient1 || 0, 0, 1000);
  const ing2 = validateFloat(ingredients.ingredient2 || 0, 0, 1000);
  const ing3 = validateFloat(ingredients.ingredient3 || 0, 0, 1000);
  
  if (!ing1.valid) return { valid: false, values: null, error: 'Ingrédient 1: ' + ing1.error };
  if (!ing2.valid) return { valid: false, values: null, error: 'Ingrédient 2: ' + ing2.error };
  if (!ing3.valid) return { valid: false, values: null, error: 'Ingrédient 3: ' + ing3.error };
  
  const total = ing1.value + ing2.value + ing3.value;
  if (total === 0) {
    return { valid: false, values: null, error: 'Au moins un ingrédient requis' };
  }
  
  return {
    valid: true,
    values: {
      ingredient1: ing1.value,
      ingredient2: ing2.value,
      ingredient3: ing3.value
    },
    error: null
  };
}

/**
 * Valider état boolean
 * @param {any} state - État
 * @returns {Object} - {valid: boolean, value: boolean, error: string}
 */
function validateBoolean(state) {
  if (typeof state === 'boolean') {
    return { valid: true, value: state, error: null };
  }
  
  if (state === 'true' || state === 'on' || state === '1' || state === 1) {
    return { valid: true, value: true, error: null };
  }
  
  if (state === 'false' || state === 'off' || state === '0' || state === 0) {
    return { valid: true, value: false, error: null };
  }
  
  return { valid: false, value: null, error: 'Valeur booléenne invalide' };
}

module.exports = {
  sanitizeString,
  validateInteger,
  validateFloat,
  validateValveId,
  validatePumpId,
  validatePercentage,
  validateTemperature,
  validatePressure,
  validateLevel,
  validateFlow,
  validateUserLevel,
  validateUsername,
  validatePassword,
  validateDate,
  validateDateRange,
  validateRecipeName,
  validateRecipeIngredients,
  validateBoolean
};
