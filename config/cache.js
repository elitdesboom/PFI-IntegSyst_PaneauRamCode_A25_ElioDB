/**
 * @file     cache.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Système de cache en mémoire
 * @details  Cache simple pour optimiser les requêtes fréquentes
 */

const { CACHE_CONFIG } = require('./constants');

/**
 * Stockage du cache en mémoire
 */
const cacheStore = new Map();

/**
 * Définir une valeur dans le cache
 * @param {string} key - Clé du cache
 * @param {any} value - Valeur à stocker
 * @param {number} ttl - Durée de vie en millisecondes (optionnel)
 */
function set(key, value, ttl = CACHE_CONFIG.REALTIME_DATA_TTL) {
  const expiresAt = Date.now() + ttl;
  cacheStore.set(key, {
    value,
    expiresAt
  });
}

/**
 * Récupérer une valeur du cache
 * @param {string} key - Clé du cache
 * @returns {any|null} - Valeur ou null si expirée/inexistante
 */
function get(key) {
  const cached = cacheStore.get(key);
  
  if (!cached) {
    return null;
  }
  
  // Vérifier expiration
  if (Date.now() > cached.expiresAt) {
    cacheStore.delete(key);
    return null;
  }
  
  return cached.value;
}

/**
 * Supprimer une entrée du cache
 * @param {string} key - Clé à supprimer
 */
function del(key) {
  cacheStore.delete(key);
}

/**
 * Vider tout le cache
 */
function clear() {
  cacheStore.clear();
}

/**
 * Récupérer une valeur ou l'initialiser avec une fonction
 * @param {string} key - Clé du cache
 * @param {Function} fetchFn - Fonction pour récupérer la valeur si non cachée
 * @param {number} ttl - Durée de vie en millisecondes
 * @returns {Promise<any>} - Valeur cachée ou nouvellement récupérée
 */
async function getOrSet(key, fetchFn, ttl = CACHE_CONFIG.REALTIME_DATA_TTL) {
  const cached = get(key);
  
  if (cached !== null) {
    return cached;
  }
  
  const value = await fetchFn();
  set(key, value, ttl);
  return value;
}

/**
 * Nettoyer les entrées expirées (à appeler périodiquement)
 */
function cleanup() {
  const now = Date.now();
  for (const [key, entry] of cacheStore.entries()) {
    if (now > entry.expiresAt) {
      cacheStore.delete(key);
    }
  }
}

/**
 * Obtenir statistiques du cache
 * @returns {Object} - Statistiques
 */
function stats() {
  let expired = 0;
  let active = 0;
  const now = Date.now();
  
  for (const entry of cacheStore.values()) {
    if (now > entry.expiresAt) {
      expired++;
    } else {
      active++;
    }
  }
  
  return {
    total: cacheStore.size,
    active,
    expired
  };
}

// Nettoyer le cache toutes les 60 secondes
setInterval(cleanup, 60000);

module.exports = {
  set,
  get,
  del,
  clear,
  getOrSet,
  cleanup,
  stats
};
