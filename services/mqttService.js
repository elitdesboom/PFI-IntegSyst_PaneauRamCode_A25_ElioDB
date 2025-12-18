/**
 * @file     mqttService.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Service pour gérer les commandes MQTT
 */

const mqttClient = require('../config/mqtt');
const logger = require('../helpers/logger');
const validator = require('../helpers/validator');

/**
 * Valider une valeur avant publication MQTT selon le type de commande
 * @param {string} topic - Topic MQTT
 * @param {string|number} value - Valeur à valider
 * @returns {object} { valid: boolean, sanitizedValue: any, error: string }
 */
function validateMQTTCommand(topic, value) {
  // IMPORTANT: Vérifier les valves ON/OFF en premier (ValveEEC, ValveEEF)
  if (topic.includes('ValveEEC') || topic.includes('ValveEEF')) {
    const strValue = value.toString().toLowerCase();
    if (!['on', 'off'].includes(strValue)) {
      return {
        valid: false,
        sanitizedValue: 'off',
        error: `Valve ON/OFF: valeur "${value}" invalide. Doit être "on" ou "off".`
      };
    }
    return { valid: true, sanitizedValue: strValue, error: null };
  }
  
  // Valves avec pourcentage (0-100%) - GB, PB, EC, EF
  if (topic.includes('/valve') || topic.includes('/Valve')) {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
      return {
        valid: false,
        sanitizedValue: Math.max(0, Math.min(100, numValue || 0)),
        error: `Valve: valeur ${value} invalide. Doit être entre 0-100%. Auto-correction: ${Math.max(0, Math.min(100, numValue || 0))}`
      };
    }
    return { valid: true, sanitizedValue: numValue, error: null };
  }
  
  // Consignes de niveau (0-100%)
  if (topic.includes('ConsNiv')) {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
      return {
        valid: false,
        sanitizedValue: Math.max(0, Math.min(100, numValue || 0)),
        error: `Consigne niveau: valeur ${value} invalide. Doit être entre 0-100%.`
      };
    }
    return { valid: true, sanitizedValue: numValue, error: null };
  }
  
  // Consignes de température (0-100°C selon specs)
  if (topic.includes('ConsTmp') || topic.includes('Tmp')) {
    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
      return {
        valid: false,
        sanitizedValue: Math.max(0, Math.min(100, numValue || 0)),
        error: `Température: valeur ${value} invalide. Doit être entre 0-100°C.`
      };
    }
    return { valid: true, sanitizedValue: numValue, error: null };
  }
  
  // Commandes on/off (pompe, moteurs, etc.)
  if (topic.includes('Pompe') || topic.includes('mot')) {
    const strValue = value.toString().toLowerCase();
    if (!['on', 'off'].includes(strValue)) {
      return {
        valid: false,
        sanitizedValue: 'off',
        error: `Commande on/off: valeur "${value}" invalide. Doit être "on" ou "off".`
      };
    }
    return { valid: true, sanitizedValue: strValue, error: null };
  }
  
  // Commandes GO/STOP (aspirateur)
  if (topic.includes('force') || topic.includes('aspirateur')) {
    const strValue = value.toString().toUpperCase();
    if (!['GO', 'STOP'].includes(strValue)) {
      return {
        valid: false,
        sanitizedValue: 'STOP',
        error: `Commande aspirateur: valeur "${value}" invalide. Doit être "GO" ou "STOP".`
      };
    }
    return { valid: true, sanitizedValue: strValue, error: null };
  }
  
  // Mode (auto/manuel)
  if (topic.includes('Mode') || topic.includes('mode')) {
    const strValue = value.toString().toLowerCase();
    if (!['auto', 'manuel', 'manual'].includes(strValue)) {
      return {
        valid: false,
        sanitizedValue: 'manuel',
        error: `Mode: valeur "${value}" invalide. Doit être auto/manuel.`
      };
    }
    return { valid: true, sanitizedValue: strValue, error: null };
  }
  
  // Par défaut, accepter la valeur telle quelle
  return { valid: true, sanitizedValue: value, error: null };
}

/**
 * Obtenir les données en temps réel de tous les systèmes
 */
function getRealtimeData() {
  const data = mqttClient.getRealtimeData();
  return {
    connected: mqttClient.isConnectedMQTT(),
    data: data,
    timestamp: new Date().toISOString()
  };
}

/**
 * Obtenir le statut de connexion MQTT
 */
function getMQTTStatus() {
  return {
    connected: mqttClient.isConnectedMQTT(),
    timestamp: new Date().toISOString()
  };
}

/**
 * Publier une commande MQTT generique avec validation
 * @param {string} topic - Topic MQTT
 * @param {string} message - Message a envoyer
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 * @param {string} description - Description pour le journal
 */
function publishMQTT(topic, message, userId, username, description) {
  return new Promise((resolve, reject) => {
    // Valider la commande AVANT publication
    const validation = validateMQTTCommand(topic, message);
    
    if (!validation.valid) {
      // Commande invalide - logger l'erreur et refuser
      logger.logCommande(
        username, 
        `⚠️ COMMANDE MQTT REJETÉE: ${description || topic}`, 
        `Valeur: ${message} (invalide) → ${validation.error}`,
        topic
      );
      
      reject(new Error(validation.error));
      return;
    }
    
    // Utiliser la valeur validée/sanitisée
    const sanitizedMessage = validation.sanitizedValue.toString();
    
    mqttClient.publishCommand(topic, sanitizedMessage, (err) => {
      if (err) {
        reject(err);
      } else {
        // Logger la commande validée
        logger.logCommande(
          username, 
          description || topic, 
          sanitizedMessage, 
          topic
        );
        
        resolve({
          success: true,
          topic: topic,
          message: sanitizedMessage,
          description: description
        });
      }
    });
  });
}

module.exports = {
  getRealtimeData,
  getMQTTStatus,
  publishMQTT,
  validateMQTTCommand // Exporter pour tests
};
