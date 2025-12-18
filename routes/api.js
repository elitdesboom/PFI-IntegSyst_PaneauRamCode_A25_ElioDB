/**
 * @file     api.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  2.1
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Routes API RESTful avec MQTT et validation
 */

const express = require('express');
const router = express.Router();
const mqttService = require('../services/mqttService');
const realtimeController = require('../controllers/realtimeController');
const reportsController = require('../controllers/reportsController');
const validator = require('../helpers/validator');
const mqttCommandHelper = require('../helpers/mqttCommandHelper');
const { sendBadRequest } = require('../helpers/responseHelper');
const { requireAuthAPI } = require('../middleware/authMiddleware');
const { requireLevelAPI } = require('../middleware/roleMiddleware');

// ========================================================================
// ROUTES COMMANDES MQTT (Niveau 2+ - Opérateur)
// ========================================================================
const commandsRoutes = express.Router();
commandsRoutes.use(requireAuthAPI, requireLevelAPI(2));

// POST /api/commands/camera - Contrôler caméra
commandsRoutes.post('/camera', (req, res) => {
  const { state } = req.body;
  if (!['on', 'off'].includes(state)) {
    return res.status(400).json({ error: 'État invalide' });
  }
  console.log(`Caméra ${state} par ${req.session.user.username}`);
  res.json({ success: true, message: `Caméra ${state}`, camera_state: state });
});

router.use('/commands', commandsRoutes);

// ========================================================================
// ROUTES MELANGEUR (Niveau 2+ - Operateur) - Critere 1.9
// ========================================================================
const melangeurRoutes = express.Router();
melangeurRoutes.use(requireAuthAPI, requireLevelAPI(2));

// POST /api/melangeur/:moteur - Controler moteur (motA, motB, motC)
melangeurRoutes.post('/:moteur', async (req, res) => {
  try {
    const moteur = req.params.moteur;
    const state = req.body.state;
    
    // Validation moteur
    if (!mqttCommandHelper.isValidMoteur(moteur)) {
      return sendBadRequest(res, 'Moteur invalide. Valeurs: motA, motB, motC');
    }
    
    // Validation state
    if (!mqttCommandHelper.validateOnOffState(state, res)) {
      return; // L'erreur a déjà été envoyée
    }
    
    const moteurLabel = moteur.toUpperCase().replace('MOT', 'Moteur ');
    
    await mqttService.publishMQTT(
      `RAM/melangeur/cmd/${moteur}`,
      state,
      req.session.user.id,
      req.session.user.username,
      `${moteurLabel} ${state.toUpperCase()}`
    );
    
    res.json({ 
      success: true, 
      message: `${moteurLabel} ${state === 'on' ? 'démarré' : 'arrêté'}` 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/melangeur/mode - Changer mode (auto/manuel)
melangeurRoutes.post('/mode', async (req, res) => {
  try {
    const mode = req.body.mode;
    if (!['auto', 'manuel'].includes(mode)) {
      return sendBadRequest(res, 'Mode invalide. Valeurs: auto, manuel');
    }
    
    await mqttService.publishMQTT(
      'RAM/melangeur/cmd/mode',
      mode,
      req.session.user.id,
      req.session.user.username,
      `Mode mélangeur: ${mode}`
    );
    
    res.json({ success: true, message: `Mode mélangeur changé à ${mode}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/melangeur/recette - Définir recette (3 entiers séparés par "-")
melangeurRoutes.post('/recette', async (req, res) => {
  try {
    const recette = req.body.recette; // Format: "100-200-150"
    
    // Valider format (3 entiers séparés par -)
    const parts = recette.split('-');
    if (parts.length !== 3 || parts.some(p => isNaN(parseInt(p)))) {
      return sendBadRequest(res, 'Format recette invalide. Format attendu: "100-200-150" (3 entiers en grammes séparés par -)');
    }
    
    await mqttService.publishMQTT(
      'RAM/melangeur/cmd/recette',
      recette,
      req.session.user.id,
      req.session.user.username,
      `Recette définie: ${recette}`
    );
    
    res.json({ success: true, message: `Recette définie: ${recette} grammes` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/melangeur/recetteGo - Contrôle recette (stop/go/flush)
melangeurRoutes.post('/recetteGo', async (req, res) => {
  try {
    const command = req.body.command;
    if (!['stop', 'go', 'flush'].includes(command)) {
      return sendBadRequest(res, 'Commande invalide. Valeurs: stop, go, flush');
    }
    
    await mqttService.publishMQTT(
      'RAM/melangeur/cmd/recetteGo',
      command,
      req.session.user.id,
      req.session.user.username,
      `Recette: ${command.toUpperCase()}`
    );
    
    res.json({ success: true, message: `Recette: ${command}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.use('/melangeur', melangeurRoutes);

// ========================================================================
// ROUTES PANNEAU RAM (Niveau 2+ - Operateur) - Critere 1.1
// ========================================================================
const panneauRoutes = express.Router();
panneauRoutes.use(requireAuthAPI, requireLevelAPI(2));

// POST /api/panneau/valve/:valveName - Controler valve (ValveGB, ValvePB, ValveEC, ValveEF, ValveEEC, ValveEEF)
panneauRoutes.post('/valve/:valveName', async (req, res) => {
  try {
    const valveName = req.params.valveName;
    const validValves = ['ValveGB', 'ValvePB', 'ValveEC', 'ValveEF', 'ValveEEC', 'ValveEEF'];
    
    if (!validValves.includes(valveName)) {
      return sendBadRequest(res, 'Valve invalide. Valves valides: ' + validValves.join(', '));
    }
    
    // Valves proportionnelles (0-100%)
    if (['ValveGB', 'ValvePB', 'ValveEC', 'ValveEF'].includes(valveName)) {
      const pourcentage = mqttCommandHelper.validatePercentageWithError(req.body.pourcentage, res);
      if (pourcentage === null) {
        return; // Erreur 400 déjà envoyée
      }
      
      await mqttService.publishMQTT(
        `RAM/panneau/cmd/${valveName}`,
        pourcentage.toString(),
        req.session.user.id,
        req.session.user.username,
        `${valveName} ${pourcentage}%`
      );
      return res.json({ success: true, message: `${valveName} réglée à ${pourcentage}%` });
    }
    
    // Valves tout ou rien (on/off)
    if (['ValveEEC', 'ValveEEF'].includes(valveName)) {
      const state = req.body.state;
      if (!['on', 'off'].includes(state)) {
        return sendBadRequest(res, 'Etat doit etre "on" ou "off"');
      }
      
      await mqttService.publishMQTT(
        `RAM/panneau/cmd/${valveName}`,
        state,
        req.session.user.id,
        req.session.user.username,
        `${valveName} ${state.toUpperCase()}`
      );
      return res.json({ success: true, message: `${valveName} ${state === 'on' ? 'ouverte' : 'fermée'}` });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/panneau/pump - Controler pompe (on/off)
panneauRoutes.post('/pump', async (req, res) => {
  try {
    const state = req.body.state;
    if (!['on', 'off'].includes(state)) {
      return sendBadRequest(res, 'Etat doit etre "on" ou "off"');
    }
    
    const result = await mqttService.publishMQTT(
      'RAM/panneau/cmd/Pompe',
      state,
      req.session.user.id,
      req.session.user.username,
      `Pompe ${state.toUpperCase()}`
    );
    
    // Ajouter un message user-friendly
    res.json({ 
      success: true, 
      message: `Pompe ${state === 'on' ? 'démarrée' : 'arrêtée'} avec succès`,
      topic: result.topic,
      command: result.message
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.use('/panneau', panneauRoutes);

// ========================================================================
// ROUTES ASPIRATEUR (Niveau 2+ - Operateur) - Critere 1.4
// ========================================================================
const aspirateurRoutes = express.Router();
aspirateurRoutes.use(requireAuthAPI, requireLevelAPI(2));

// POST /api/aspirateur/force - Demarrage/Arret force (GO ou STOP)
aspirateurRoutes.post('/force', async (req, res) => {
  try {
    const command = req.body.command;
    if (!['GO', 'STOP'].includes(command)) {
      return sendBadRequest(res, 'Commande doit etre "GO" ou "STOP"');
    }
    
    await mqttService.publishMQTT(
      'RAM/aspirateur/cmd/force',
      command,
      req.session.user.id,
      req.session.user.username,
      'Aspirateur ' + command
    );
    res.json({ success: true, message: `Aspirateur ${command === 'GO' ? 'démarré' : 'arrêté'}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.use('/aspirateur', aspirateurRoutes);

// ========================================================================
// ROUTES CONSULTATION (Niveau 1+ - Tous)
// ========================================================================
const statusRoutes = express.Router();
statusRoutes.use(requireAuthAPI);

// GET /api/status/system - État du système
statusRoutes.get('/system', (req, res) => {
  try {
    res.json(mqttService.getRealtimeData());
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/status/mqtt - Connexion MQTT
statusRoutes.get('/mqtt', (req, res) => {
  try {
    res.json(mqttService.getMQTTStatus());
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.use('/status', statusRoutes);

// ========================================================================
// ROUTES TEMPS RÉEL (Niveau 1+ - Tous)
// ========================================================================
const realtimeRoutes = express.Router();
realtimeRoutes.use(requireAuthAPI);

// GET /api/realtime/all - Toutes données temps réel
realtimeRoutes.get('/all', realtimeController.getAllRealtimeData);

// GET /api/realtime/powermeter - Données Power Meter
realtimeRoutes.get('/powermeter', realtimeController.getPowerMeterData);

// GET /api/realtime/melangeur - Données mélangeur
realtimeRoutes.get('/melangeur', realtimeController.getMelangeurData);

// GET /api/realtime/balance - Données balance
realtimeRoutes.get('/balance', realtimeController.getBalanceData);

// GET /api/realtime/panneau - Données panneau RAM
realtimeRoutes.get('/panneau', realtimeController.getPaneauRAMData);

// GET /api/realtime/valves_purge - Données valves purge
realtimeRoutes.get('/valves_purge', realtimeController.getValvesPurgeData);

// GET /api/realtime/aspiration - Données aspiration
realtimeRoutes.get('/aspiration', realtimeController.getAspirationData);

router.use('/realtime', realtimeRoutes);

// ========================================================================
// ROUTES RAPPORTS (Niveau 3+ - Contremaître)
// ========================================================================
const reportsRoutes = express.Router();
reportsRoutes.use(requireAuthAPI, requireLevelAPI(3));

// POST /api/reports/date-range - Rapport par plage de dates
reportsRoutes.post('/date-range', reportsController.generateDateRangeReport);

// GET /api/reports/user/:userId - Rapport par utilisateur
reportsRoutes.get('/user/:userId', reportsController.generateUserReport);

// POST /api/reports/export - Exporter en CSV
reportsRoutes.post('/export', reportsController.exportReport);

router.use('/reports', reportsRoutes);

// ========================================
// AUTOMATIC CONTROL ROUTES
module.exports = router;
