/**
 * @file     cameraController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour la caméra IP
 */

const cameraService = require('../services/cameraService');
const { sendSuccess, sendError } = require('../helpers/responseHelper');

/**
 * Diffuser le flux vidéo MJPEG
 * @route GET /api/camera/stream
 * @access Niveau 2+ (Opérateur)
 */
async function streamVideo(req, res) {
  try {
    const stream = await cameraService.getVideoStream();
    
    res.writeHead(200, {
      'Content-Type': 'multipart/x-mixed-replace; boundary=--myboundary',
      'Cache-Control': 'no-cache',
      'Connection': 'close',
      'Pragma': 'no-cache'
    });
    
    stream.pipe(res);
    
    stream.on('error', (err) => {
      console.error('Erreur flux caméra:', err.message);
      res.end();
    });
    
    req.on('close', () => {
      stream.destroy();
    });
    
  } catch (error) {
    console.error('Erreur démarrage flux:', error.message);
    res.status(503).json({
      success: false,
      error: 'Caméra indisponible',
      details: error.message
    });
  }
}

/**
 * Obtenir un snapshot (image fixe)
 * @route GET /api/camera/snapshot
 * @access Niveau 2+ (Opérateur)
 */
async function getSnapshot(req, res) {
  try {
    const imageBuffer = await cameraService.getSnapshot();
    
    res.writeHead(200, {
      'Content-Type': 'image/jpeg',
      'Content-Length': imageBuffer.length,
      'Cache-Control': 'no-cache'
    });
    
    res.end(imageBuffer);
    
  } catch (error) {
    sendError(res, 'Impossible de capturer le snapshot', 503);
  }
}

/**
 * Obtenir le dernier snapshot reçu via MQTT
 * @route GET /api/camera/mqtt-snapshot
 * @access Niveau 2+ (Opérateur)
 */
function getMQTTSnapshot(req, res) {
  const snapshot = cameraService.getLastMQTTSnapshot();
  
  if (!snapshot) {
    return sendError(res, 'Aucun snapshot disponible', 404);
  }
  
  res.writeHead(200, {
    'Content-Type': snapshot.contentType,
    'Content-Length': snapshot.image.length,
    'Cache-Control': 'no-cache',
    'X-Timestamp': snapshot.timestamp.toISOString()
  });
  
  res.end(snapshot.image);
}

/**
 * Contrôler le PTZ de la caméra
 * @route POST /api/camera/ptz
 * @access Niveau 3+ (Contremaître)
 */
async function controlPTZ(req, res) {
  const { action, speed } = req.body;
  const user = req.session.user;
  
  if (!action) {
    return sendError(res, 'Action PTZ requise', 400);
  }
  
  const validActions = ['up', 'down', 'left', 'right', 'zoomin', 'zoomout', 'stop'];
  if (!validActions.includes(action)) {
    return sendError(res, 'Action PTZ invalide', 400);
  }
  
  try {
    const result = await cameraService.controlPTZ(
      action,
      speed || 50,
      user.id,
      user.username
    );
    
    sendSuccess(res, result, `Commande PTZ: ${action}`);
    
  } catch (error) {
    sendError(res, error.message, 503);
  }
}

/**
 * Publier commande caméra via MQTT
 * @route POST /api/camera/command
 * @access Niveau 2+ (Opérateur)
 */
function publishCommand(req, res) {
  const { command } = req.body;
  const user = req.session.user;
  
  if (!command) {
    return sendError(res, 'Commande requise', 400);
  }
  
  const validCommands = ['on', 'off', 'snapshot', 'record'];
  if (!validCommands.includes(command)) {
    return sendError(res, 'Commande invalide', 400);
  }
  
  cameraService.publishCameraCommand(command, user.id, user.username);
  
  sendSuccess(res, { command }, `Commande caméra envoyée: ${command}`);
}

/**
 * Vérifier le statut de la caméra
 * @route GET /api/camera/status
 * @access Niveau 2+ (Opérateur)
 */
async function getCameraStatus(req, res) {
  const status = await cameraService.checkCameraStatus();
  sendSuccess(res, status);
}

module.exports = {
  streamVideo,
  getSnapshot,
  getMQTTSnapshot,
  controlPTZ,
  publishCommand,
  getCameraStatus
};
