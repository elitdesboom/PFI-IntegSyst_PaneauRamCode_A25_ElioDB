/**
 * @file     cameraService.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Service de gestion caméra IP
 * @details  Gestion flux vidéo MJPEG, snapshots, contrôle PTZ via MQTT
 */

const http = require('http');
const https = require('https');
const mqttClient = require('../config/mqtt');
const logger = require('../helpers/logger');

/**
 * Configuration caméra IP (conforme annexe VIII - IP: 172.17.15.110)
 */
const CAMERA_CONFIG = {
  host: '172.17.15.110',  // IP caméra selon annexe VIII du cahier des charges
  port: 8080,  // Port standard pour caméras IP MJPEG
  username: 'admin',
  password: 'admin',
  
  // URLs typiques pour caméras IP
  streamUrl: '/video.mjpeg',  // Flux MJPEG (essayer aussi /video ou /mjpeg)
  snapshotUrl: '/snapshot.jpg',  // Image fixe (essayer aussi /snapshot ou /image.jpg)
  
  // Support PTZ (Pan-Tilt-Zoom) si disponible
  ptzEnabled: true,
  ptzCommandTopic: 'RAM/camera/cmd'  // Topic MQTT pour commandes PTZ
};

/**
 * Store pour le dernier snapshot reçu via MQTT
 */
let lastSnapshot = {
  image: null,
  timestamp: null,
  format: 'jpeg'
};

/**
 * Obtenir le flux vidéo MJPEG depuis la caméra IP
 * @returns {Promise<Stream>}
 */
function getVideoStream() {
  return new Promise((resolve, reject) => {
    const auth = 'Basic ' + Buffer.from(`${CAMERA_CONFIG.username}:${CAMERA_CONFIG.password}`).toString('base64');
    
    const options = {
      host: CAMERA_CONFIG.host,
      port: CAMERA_CONFIG.port,
      path: CAMERA_CONFIG.streamUrl,
      method: 'GET',
      headers: {
        'Authorization': auth
      }
    };
    
    const protocol = CAMERA_CONFIG.port === 443 ? https : http;
    
    const req = protocol.request(options, (res) => {
      if (res.statusCode === 200) {
        console.log('[CAMERA] Flux caméra démarré');
        resolve(res);
      } else {
        reject(new Error(`Erreur caméra: ${res.statusCode}`));
      }
    });
    
    req.on('error', (err) => {
      console.error('[CAMERA] Erreur connexion caméra:', err.message);
      reject(err);
    });
    
    req.setTimeout(10000, () => {
      req.abort();
      reject(new Error('Timeout connexion caméra'));
    });
    
    req.end();
  });
}

/**
 * Obtenir un snapshot (image fixe) depuis la caméra
 * @returns {Promise<Buffer>}
 */
function getSnapshot() {
  return new Promise((resolve, reject) => {
    const auth = 'Basic ' + Buffer.from(`${CAMERA_CONFIG.username}:${CAMERA_CONFIG.password}`).toString('base64');
    
    const options = {
      host: CAMERA_CONFIG.host,
      port: CAMERA_CONFIG.port,
      path: CAMERA_CONFIG.snapshotUrl,
      method: 'GET',
      headers: {
        'Authorization': auth
      }
    };
    
    const protocol = CAMERA_CONFIG.port === 443 ? https : http;
    
    const req = protocol.request(options, (res) => {
      if (res.statusCode === 200) {
        const chunks = [];
        
        res.on('data', (chunk) => {
          chunks.push(chunk);
        });
        
        res.on('end', () => {
          const imageBuffer = Buffer.concat(chunks);
          console.log('[CAMERA] Snapshot caméra capturé');
          resolve(imageBuffer);
        });
      } else {
        reject(new Error(`Erreur snapshot: ${res.statusCode}`));
      }
    });
    
    req.on('error', (err) => {
      reject(err);
    });
    
    req.setTimeout(5000, () => {
      req.abort();
      reject(new Error('Timeout snapshot caméra'));
    });
    
    req.end();
  });
}

/**
 * Contrôler le PTZ (Pan-Tilt-Zoom) de la caméra
 * @param {string} action - up/down/left/right/zoomin/zoomout/stop
 * @param {number} speed - Vitesse (1-100)
 * @param {number} userId - ID utilisateur
 * @param {string} username - Nom utilisateur
 */
function controlPTZ(action, speed = 50, userId, username) {
  if (!CAMERA_CONFIG.ptzEnabled) {
    return Promise.reject(new Error('PTZ non supporté par cette caméra'));
  }
  
  return new Promise((resolve, reject) => {
    const auth = 'Basic ' + Buffer.from(`${CAMERA_CONFIG.username}:${CAMERA_CONFIG.password}`).toString('base64');
    
    // Paramètres PTZ selon action
    const ptzParams = {
      'up': `act=up&speed=${speed}`,
      'down': `act=down&speed=${speed}`,
      'left': `act=left&speed=${speed}`,
      'right': `act=right&speed=${speed}`,
      'zoomin': `act=zoomin&speed=${speed}`,
      'zoomout': `act=zoomout&speed=${speed}`,
      'stop': 'act=stop'
    };
    
    const params = ptzParams[action];
    if (!params) {
      return reject(new Error('Action PTZ invalide'));
    }
    
    const options = {
      host: CAMERA_CONFIG.host,
      port: CAMERA_CONFIG.port,
      path: `${CAMERA_CONFIG.ptzUrl}?${params}`,
      method: 'GET',
      headers: {
        'Authorization': auth
      }
    };
    
    const protocol = CAMERA_CONFIG.port === 443 ? https : http;
    
    const req = protocol.request(options, (res) => {
      if (res.statusCode === 200) {
        logger.logCommande(`Caméra PTZ: ${action}`, userId, username);
        resolve({ success: true, action, speed });
      } else {
        reject(new Error(`Erreur PTZ: ${res.statusCode}`));
      }
    });
    
    req.on('error', (err) => {
      reject(err);
    });
    
    req.setTimeout(5000, () => {
      req.abort();
      reject(new Error('Timeout commande PTZ'));
    });
    
    req.end();
  });
}

/**
 * Recevoir snapshot via MQTT depuis Raspberry Pi
 * (Alternative si la caméra est connectée au Raspberry)
 */
function receiveMQTTSnapshot(imageBuffer, format = 'jpeg') {
  lastSnapshot = {
    image: imageBuffer,
    timestamp: new Date(),
    format: format
  };
  
  console.log('[CAMERA] Snapshot MQTT reçu');
}

/**
 * Obtenir le dernier snapshot reçu via MQTT
 */
function getLastMQTTSnapshot() {
  if (!lastSnapshot.image) {
    return null;
  }
  
  return {
    image: lastSnapshot.image,
    timestamp: lastSnapshot.timestamp,
    format: lastSnapshot.format,
    contentType: `image/${lastSnapshot.format}`
  };
}

/**
 * Publier commande caméra via MQTT (si contrôle via Raspberry)
 * @param {string} command - on/off/snapshot/record
 */
function publishCameraCommand(command, userId, username) {
  const topic = 'pfi/camera/command';
  const payload = JSON.stringify({
    command: command,
    timestamp: new Date().toISOString(),
    user_id: userId,
    username: username
  });
  
  mqttClient.publish(topic, payload, { qos: 1 }, (err) => {
    if (err) {
      console.error('[CAMERA] Erreur MQTT caméra:', err.message);
    } else {
      logger.logCommande(username, 'CAMERA_CMD', command, 'RAM/camera/cmd');
    }
  });
}

/**
 * Vérifier si la caméra est accessible
 */
function checkCameraStatus() {
  return new Promise((resolve) => {
    const options = {
      host: CAMERA_CONFIG.host,
      port: CAMERA_CONFIG.port,
      path: '/',
      method: 'HEAD',
      timeout: 3000
    };
    
    const protocol = CAMERA_CONFIG.port === 443 ? https : http;
    
    const req = protocol.request(options, (res) => {
      resolve({
        online: res.statusCode < 500,
        statusCode: res.statusCode,
        host: CAMERA_CONFIG.host
      });
    });
    
    req.on('error', () => {
      resolve({
        online: false,
        statusCode: 0,
        host: CAMERA_CONFIG.host
      });
    });
    
    req.setTimeout(3000, () => {
      req.abort();
      resolve({
        online: false,
        statusCode: 0,
        host: CAMERA_CONFIG.host
      });
    });
    
    req.end();
  });
}

module.exports = {
  getVideoStream,
  getSnapshot,
  controlPTZ,
  receiveMQTTSnapshot,
  getLastMQTTSnapshot,
  publishCameraCommand,
  checkCameraStatus,
  CAMERA_CONFIG
};
