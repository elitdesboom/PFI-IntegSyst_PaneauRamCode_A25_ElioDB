/**
 * @file     realtimeController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.1
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur données temps réel avec cache
 * @details  Requis PFI: "Visualiser en temps réel les valeurs issues de l'unité de contrôle énergétique (Power Meter)"
 *           + état mélangeur, niveaux ingrédients, état Panneau RAM
 */

const { sendSuccess, sendError } = require('../helpers/responseHelper');
const cache = require('../config/cache');
const { CACHE_CONFIG } = require('../config/constants');

// Store des dernières données reçues via MQTT (mis à jour par mqtt.js)
let realtimeData = {
  panneau_ram: {
    niveau1: 0,
    niveau2: 0,
    temp1: 0,
    valves: [0, 0, 0, 0, 'off', 'off'],
    pompe: false,
    timestamp: null
  },
  powermeter: {
    Van: 0,
    Vbn: 0,
    Vab: 0,
    Ia: 0,
    Ib: 0,
    KW: 0,
    KWh: 0,
    FP: 0,
    timestamp: null
  },
  melangeur: {
    motA: 'off',
    motB: 'off',
    motC: 'off',
    recetteStatut: '---',
    timestamp: null
  },
  balance: {
    poids: 0,
    tare: 0,
    unite: 'kg',
    timestamp: null
  },
  valves_purge: {
    ouverture_pb: 0,
    ouverture_gb: 0,
    timestamp: null
  },
  aspiration: {
    nivA: 0,
    nivB: 0,
    nivC: 0,
    sequence: '---',
    timestamp: null
  }
};

/**
 * Mettre à jour données (appelé par mqtt.js)
 * @param {string} systeme - Nom système
 * @param {Object} data - Nouvelles données
 */
function updateRealtimeData(systeme, data) {
  if (realtimeData[systeme]) {
    realtimeData[systeme] = {
      ...realtimeData[systeme],
      ...data,
      timestamp: new Date()
    };
    // Invalider le cache quand les données changent
    cache.del(`realtime_${systeme}`);
    cache.del('realtime_all');
  }
}

/**
 * Obtenir toutes données temps réel (API) avec cache
 */
function getAllRealtimeData(req, res) {
  try {
    const cachedData = cache.get('realtime_all');
    if (cachedData) {
      return sendSuccess(res, { data: cachedData, cached: true });
    }
    
    cache.set('realtime_all', realtimeData, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { data: realtimeData, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données temps réel');
  }
}

/**
 * Obtenir données Panneau RAM (API) avec cache
 */
function getPaneauRAMData(req, res) {
  try {
    const cachedData = cache.get('realtime_paneauram');
    if (cachedData) {
      return sendSuccess(res, { panneau_ram: cachedData, cached: true });
    }
    
    cache.set('realtime_paneauram', realtimeData.paneauram, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { panneau_ram: realtimeData.paneauram, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Panneau RAM');
  }
}

/**
 * Obtenir données Power Meter (API) avec cache
 */
function getPowerMeterData(req, res) {
  try {
    const cachedData = cache.get('realtime_powermeter');
    if (cachedData) {
      return sendSuccess(res, { power_meter: cachedData, cached: true });
    }
    
    cache.set('realtime_powermeter', realtimeData.powermeter, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { power_meter: realtimeData.powermeter, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Power Meter');
  }
}

/**
 * Obtenir données Mélangeur (API) avec cache
 */
function getMelangeurData(req, res) {
  try {
    const cachedData = cache.get('realtime_melangeur');
    if (cachedData) {
      return sendSuccess(res, { melangeur: cachedData, cached: true });
    }
    
    cache.set('realtime_melangeur', realtimeData.melangeur, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { melangeur: realtimeData.melangeur, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Mélangeur');
  }
}

/**
 * Obtenir données Balance (API) avec cache
 */
function getBalanceData(req, res) {
  try {
    const cachedData = cache.get('realtime_balance');
    if (cachedData) {
      return sendSuccess(res, { balance: cachedData, cached: true });
    }
    
    cache.set('realtime_balance', realtimeData.balance, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { balance: realtimeData.balance, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Balance');
  }
}

/**
 * Obtenir données Valves Purge (API) avec cache
 */
function getValvesPurgeData(req, res) {
  try {
    const cachedData = cache.get('realtime_valves_purge');
    if (cachedData) {
      return sendSuccess(res, { valves_purge: cachedData, cached: true });
    }
    
    cache.set('realtime_valves_purge', realtimeData.valves_purge, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { valves_purge: realtimeData.valves_purge, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Valves Purge');
  }
}

/**
 * Obtenir données Aspiration (API) avec cache
 */
function getAspirationData(req, res) {
  try {
    const cachedData = cache.get('realtime_aspiration');
    if (cachedData) {
      return sendSuccess(res, { aspiration: cachedData, cached: true });
    }
    
    cache.set('realtime_aspiration', realtimeData.aspiration, CACHE_CONFIG.REALTIME_DATA_TTL);
    return sendSuccess(res, { aspiration: realtimeData.aspiration, cached: false });
  } catch (err) {
    return sendError(res, err, 'Erreur récupération données Aspiration');
  }
}

module.exports = {
  updateRealtimeData,
  getAllRealtimeData,
  getPaneauRAMData,
  getPowerMeterData,
  getMelangeurData,
  getBalanceData,
  getValvesPurgeData,
  getAspirationData
};
