/**
 * @file     camera.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Routes pour la caméra IP
 */

const express = require('express');
const router = express.Router();
const cameraController = require('../controllers/cameraController');
const { requireAuthAPI } = require('../middleware/authMiddleware');
const { requireLevelAPI } = require('../middleware/roleMiddleware');

// GET /api/camera/stream - Flux vidéo MJPEG (Niveau 2+)
router.get('/stream', requireAuthAPI, requireLevelAPI(2), cameraController.streamVideo);

// GET /api/camera/snapshot - Snapshot image fixe (Niveau 2+)
router.get('/snapshot', requireAuthAPI, requireLevelAPI(2), cameraController.getSnapshot);

// GET /api/camera/mqtt-snapshot - Dernier snapshot MQTT (Niveau 2+)
router.get('/mqtt-snapshot', requireAuthAPI, requireLevelAPI(2), cameraController.getMQTTSnapshot);

// GET /api/camera/status - Statut caméra (Niveau 2+)
router.get('/status', requireAuthAPI, requireLevelAPI(2), cameraController.getCameraStatus);

// POST /api/camera/ptz - Contrôle PTZ (Niveau 3+)
router.post('/ptz', requireAuthAPI, requireLevelAPI(3), cameraController.controlPTZ);

// POST /api/camera/command - Commandes MQTT (Niveau 2+)
router.post('/command', requireAuthAPI, requireLevelAPI(2), cameraController.publishCommand);

module.exports = router;
