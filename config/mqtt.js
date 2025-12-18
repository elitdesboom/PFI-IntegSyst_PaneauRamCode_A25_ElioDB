/**
 * @file     mqtt.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     05/12/2025
 * @brief    PFI - Panneau RAM - Configuration et gestion du client MQTT
 * @details  Communication avec les 6 unités Raspberry Pi via protocole MQTT
 */

const mqtt = require('mqtt');
const db = require('./database');
const realtimeController = require('../controllers/realtimeController');

// Configuration du broker MQTT (à ajuster selon le réseau de classe)
const MQTT_CONFIG = {
  host: '172.17.15.109',  
  port: 1883,
  clientId: 'superviseur_paneauram_' + Math.random().toString(16).substr(2, 8),
  reconnectPeriod: 5000,
  connectTimeout: 30000
};

// Topics MQTT conformes à l'Annexe I du cahier des charges (cmdpfi.txt)
const TOPICS = {
  // ============================================================================
  // PANNEAU RAM - États (Annexe I - lignes 226-236)
  // Visualisation temps réel : niveaux bassins, température, valves, pompe
  // ============================================================================
  PANNEAU_ETATS: {
    NIV_GB: 'RAM/panneau/etats/NivGB',        // Niveau gros bassin (0-100%)
    NIV_PB: 'RAM/panneau/etats/NivPB',        // Niveau petit bassin (0-100%)
    TMP_PB: 'RAM/panneau/etats/TmpPB',        // Température petit bassin (0-100°C)
    VALVE_GB: 'RAM/panneau/etats/ValveGB',    // Valve gros bassin (0-100%)
    VALVE_PB: 'RAM/panneau/etats/ValvePB',    // Valve petit bassin (0-100%)
    VALVE_EC: 'RAM/panneau/etats/ValveEC',    // Valve eau chaude (0-100%)
    VALVE_EF: 'RAM/panneau/etats/ValveEF',    // Valve eau froide (0-100%)
    VALVE_EEC: 'RAM/panneau/etats/ValveEEC',  // Valve entrée eau chaude (on/off)
    VALVE_EEF: 'RAM/panneau/etats/ValveEEF',  // Valve entrée eau froide (on/off)
    POMPE: 'RAM/panneau/etats/Pompe',         // État pompe (on/off)
    MODE: 'RAM/panneau/etats/Mode'            // Mode (auto/manuel)
  },
  
  // ============================================================================
  // PANNEAU RAM - Commandes (Annexe I - lignes 241-251)
  // Contrôle manuel : consignes, valves, pompe
  // ============================================================================
  PANNEAU_CMD: {
    MODE: 'RAM/panneau/cmd/Mode',             // Mode (auto/manuel)
    CONS_NIV_GB: 'RAM/panneau/cmd/ConsNivGB', // Consigne niveau gros bassin (0-100%)
    CONS_NIV_PB: 'RAM/panneau/cmd/ConsNivPB', // Consigne niveau petit bassin (0-100%)
    CONS_TMP_PB: 'RAM/panneau/cmd/ConsTmpPB', // Consigne température petit bassin (0-100°C)
    VALVE_GB: 'RAM/panneau/cmd/ValveGB',      // Valve gros bassin (0-100%)
    VALVE_PB: 'RAM/panneau/cmd/ValvePB',      // Valve petit bassin (0-100%)
    VALVE_EC: 'RAM/panneau/cmd/ValveEC',      // Valve eau chaude (0-100%)
    VALVE_EF: 'RAM/panneau/cmd/ValveEF',      // Valve eau froide (0-100%)
    VALVE_EEC: 'RAM/panneau/cmd/ValveEEC',    // Valve entrée eau chaude (on/off)
    VALVE_EEF: 'RAM/panneau/cmd/ValveEEF',    // Valve entrée eau froide (on/off)
    POMPE: 'RAM/panneau/cmd/Pompe'            // Pompe (on/off)
  },
  
  // ============================================================================
  // MÉLANGEUR - Commandes (Annexe I - lignes 270-275)
  // Contrôle moteurs et recettes
  // ============================================================================
  MELANGEUR_CMD: {
    MODE: 'RAM/melangeur/cmd/mode',           // Mode (auto/manuel)
    MOT_A: 'RAM/melangeur/cmd/motA',          // Moteur A (on/off)
    MOT_B: 'RAM/melangeur/cmd/motB',          // Moteur B (on/off)
    MOT_C: 'RAM/melangeur/cmd/motC',          // Moteur C (on/off)
    RECETTE: 'RAM/melangeur/cmd/recette',     // Recette (3 entiers séparés par "-")
    RECETTE_GO: 'RAM/melangeur/cmd/recetteGo' // Contrôle recette (stop/go/flush)
  },
  
  // ============================================================================
  // MÉLANGEUR - États (Annexe I - lignes 286-290)
  // Visualisation états moteurs et recette
  // ============================================================================
  MELANGEUR_ETATS: {
    RECETTE_STATUT: 'RAM/melangeur/etats/recetteStatut', // Statut (PROCESSING/FINISHED)
    MOT_A: 'RAM/melangeur/etats/motA',                   // État moteur A (on/off)
    MOT_B: 'RAM/melangeur/etats/motB',                   // État moteur B (on/off)
    MOT_C: 'RAM/melangeur/etats/motC'                    // État moteur C (on/off)
  },
  
  // ============================================================================
  // BALANCE - États (non explicite dans Annexe I, mais référencé dans système)
  // Visualisation temps réel du poids mesuré
  // ============================================================================
  BALANCE_ETATS: {
    POIDS: 'RAM/balance/etats/poids',         // Poids mesuré (float)
    TARE: 'RAM/balance/etats/tare',           // Valeur de tare (float)
    UNITE: 'RAM/balance/etats/unite'          // Unité de mesure ("lb" ou "kg")
  },
  
  // ============================================================================
  // POWER METER - États (Annexe I - lignes 303-310)
  // Visualisation tensions, courants, puissance, énergie
  // ============================================================================
  POWER_METER_ETATS: {
    VAN: 'RAM/powermeter/etats/Van',          // Tension phase A-N (V)
    VBN: 'RAM/powermeter/etats/Vbn',          // Tension phase B-N (V)
    VAB: 'RAM/powermeter/etats/Vab',          // Tension phase A-B (V)
    IA: 'RAM/powermeter/etats/Ia',            // Courant phase A (A)
    IB: 'RAM/powermeter/etats/Ib',            // Courant phase B (A)
    KW: 'RAM/powermeter/etats/KW',            // Puissance active (W)
    KWH: 'RAM/powermeter/etats/KWh',          // Énergie (Wh)
    FP: 'RAM/powermeter/etats/FP'             // Facteur de puissance (%)
  },
  
  // ============================================================================
  // VALVES DE PURGE - États (selon documentation technique)
  // Visualisation degré d'ouverture valves de purge Petit Bassin et Gros Bassin
  // ============================================================================
  VALVES_PURGE_ETATS: {
    OUVERTURE_PB: 'RAM/valves/etats/Ouverture_PB', // Degré d'ouverture valve purge Petit Bassin (0-100%)
    OUVERTURE_GB: 'RAM/valves/etats/Ouverture_GB'  // Degré d'ouverture valve purge Gros Bassin (0-100%)
  },
  
  // ============================================================================
  // ASPIRATEUR - Commandes (Annexe I - lignes 381-382)
  // Démarrage et arrêt forcé de l'aspirateur
  // ============================================================================
  ASPIRATEUR_CMD: {
    FORCE: 'RAM/aspirateur/cmd/force'         // Contrôle forcé (GO/STOP)
  },
  
  // ============================================================================
  // ASPIRATEUR - États (Annexe I - lignes 387-391)
  // NOTE: Annexe contient "RAM/ aspirateur" avec espace - probablement erreur
  // Utilisation sans espace selon norme MQTT
  // ============================================================================
  ASPIRATEUR_ETATS: {
    SEQUENCE: 'RAM/aspirateur/etats/sequence', // Statut séquence (PROCESSING/FINISHED)
    NIV_A: 'RAM/aspirateur/etats/NivA',        // Niveau ingrédient A (0-100%)
    NIV_B: 'RAM/aspirateur/etats/NivB',        // Niveau ingrédient B (0-100%)
    NIV_C: 'RAM/aspirateur/etats/NivC'         // Niveau ingrédient C (0-100%)
  }
};

// Client MQTT global
let mqttClient = null;
let isConnected = false;
let hasShownMQTTError = false; // Flag pour éviter spam d'erreurs

// Données en temps réel (cache)
const realtimeData = {
  panneau_ram: {
    valves: [0, 0, 0, 0, 0, 0], // Pourcentages d'ouverture valves 1-6
    pompes: [false, false], // État pompes 1-2
    capteurs: {
      pression_bassin1: 0,
      pression_bassin2: 0,
      temperature_bassin1: 0,
      niveau_bassin1: 0,
      niveau_bassin2: 0
    },
    alarmes: []
  },
  melangeur: {
    moteur: false,
    vitesse: 0,
    contenants: [100, 100, 100] // Niveaux % des 3 ingrédients
  },
  balance: {
    poids: 0,
    tare: 0,
    unite: 'kg'
  },
  power_meter: {
    voltage: 0,
    courant: 0,
    puissance: 0,
    energie: 0
  },
  valves_purge: {
    ouverture_pb: 0,  // Degré d'ouverture Petit Bassin (0-100%)
    ouverture_gb: 0   // Degré d'ouverture Gros Bassin (0-100%)
  },
  aspiration: {
    actif: false,
    puissance: 0
  }
};

/**
 * Initialise la connexion MQTT au broker
 */
function connectMQTT() {
  const url = `mqtt://${MQTT_CONFIG.host}:${MQTT_CONFIG.port}`;
  
  console.log(`\n========================================`);
  console.log(`  MQTT - Connexion au broker`);
  console.log(`========================================`);
  console.log(`URL: ${url}`);
  console.log(`Client ID: ${MQTT_CONFIG.clientId}`);
  
  mqttClient = mqtt.connect(url, {
    clientId: MQTT_CONFIG.clientId,
    reconnectPeriod: 60000, // Réessayer toutes les 60 secondes seulement
    connectTimeout: MQTT_CONFIG.connectTimeout,
    clean: true
  });
  
  // Événement: Connexion réussie
  mqttClient.on('connect', () => {
    isConnected = true;
    console.log(`\x1b[32m✓ MQTT Connecte au broker\x1b[0m`);
    
    // S'abonner à tous les topics de status et capteurs
    subscribeToAllTopics();
  });
  
  // Événement: Erreur de connexion
  mqttClient.on('error', (err) => {
    if (!hasShownMQTTError) {
      console.error(`\x1b[31m✗ MQTT Erreur:\x1b[0m`, err.message || 'Impossible de se connecter au broker');
      console.log(`\x1b[33m💡 Le broker MQTT n'est pas accessible. L'application fonctionnera sans MQTT.\x1b[0m`);
      hasShownMQTTError = true;
    }
    isConnected = false;
  });
  
  // Événement: Déconnexion
  mqttClient.on('close', () => {
    isConnected = false;
    if (!hasShownMQTTError) {
      console.log(`\x1b[33m⚠ MQTT Deconnecte du broker\x1b[0m`);
    }
  });
  
  // Événement: Reconnexion (silencieux pour éviter spam)
  mqttClient.on('reconnect', () => {
    // Ne rien afficher pour éviter le spam dans le terminal
  });
  
  // Événement: Message reçu
  mqttClient.on('message', handleMQTTMessage);
  
  return mqttClient;
}

/**
 * S'abonner à tous les topics de réception (simplifiés selon critères)
 */
function subscribeToAllTopics() {
  const subscriptions = [
    // Panneau RAM - États (visualisation temps réel - critère 1.1)
    TOPICS.PANNEAU_ETATS.NIV_GB,
    TOPICS.PANNEAU_ETATS.NIV_PB,
    TOPICS.PANNEAU_ETATS.TMP_PB,
    TOPICS.PANNEAU_ETATS.VALVE_GB,
    TOPICS.PANNEAU_ETATS.VALVE_PB,
    TOPICS.PANNEAU_ETATS.VALVE_EC,
    TOPICS.PANNEAU_ETATS.VALVE_EF,
    TOPICS.PANNEAU_ETATS.VALVE_EEC,
    TOPICS.PANNEAU_ETATS.VALVE_EEF,
    TOPICS.PANNEAU_ETATS.POMPE,
    
    // Mélangeur - États (visualisation)
    TOPICS.MELANGEUR_ETATS.RECETTE_STATUT,
    TOPICS.MELANGEUR_ETATS.MOT_A,
    TOPICS.MELANGEUR_ETATS.MOT_B,
    TOPICS.MELANGEUR_ETATS.MOT_C,
    
    // Balance - États (critère 1.3)
    TOPICS.BALANCE_ETATS.POIDS,
    TOPICS.BALANCE_ETATS.TARE,
    TOPICS.BALANCE_ETATS.UNITE,
    
    // Power Meter - États (critère 1.2)
    TOPICS.POWER_METER_ETATS.VAN,
    TOPICS.POWER_METER_ETATS.VBN,
    TOPICS.POWER_METER_ETATS.VAB,
    TOPICS.POWER_METER_ETATS.IA,
    TOPICS.POWER_METER_ETATS.IB,
    TOPICS.POWER_METER_ETATS.KW,
    TOPICS.POWER_METER_ETATS.KWH,
    TOPICS.POWER_METER_ETATS.FP,
    
    // Valves de purge - États (critère 1.1)
    TOPICS.VALVES_PURGE_ETATS.OUVERTURE_PB,
    TOPICS.VALVES_PURGE_ETATS.OUVERTURE_GB,
    
    // Aspirateur - États (critère 1.4)
    TOPICS.ASPIRATEUR_ETATS.SEQUENCE,
    TOPICS.ASPIRATEUR_ETATS.NIV_A,
    TOPICS.ASPIRATEUR_ETATS.NIV_B,
    TOPICS.ASPIRATEUR_ETATS.NIV_C
  ];
  
  subscriptions.forEach(topic => {
    mqttClient.subscribe(topic, (err) => {
      if (err) {
        console.error(`\x1b[31m✗ Erreur abonnement topic:\x1b[0m ${topic}`);
      } else {
        console.log(`\x1b[32m✓ Abonne a:\x1b[0m ${topic}`);
      }
    });
  });
}

/**
 * Gestionnaire de messages MQTT reçus (conforme au cahier des charges)
 * Les messages sont des valeurs simples (entiers ou "on"/"off"), pas des objets JSON
 */
function handleMQTTMessage(topic, message) {
  try {
    const value = message.toString();
    console.log(`\x1b[36m📥 MQTT Message reçu:\x1b[0m ${topic} = ${value}`);
    
    // Router le message selon le topic
    if (topic.startsWith('RAM/panneau/etats/')) {
      handlePanneauEtats(topic, value);
    } else if (topic.startsWith('RAM/melangeur/etats/')) {
      handleMelangeurEtats(topic, value);
    } else if (topic.startsWith('RAM/balance/etats/')) {
      handleBalanceEtats(topic, value);
    } else if (topic.startsWith('RAM/powermeter/etats/')) {
      handlePowerMeterEtats(topic, value);
    } else if (topic.startsWith('RAM/valves/etats/')) {
      handleValvesPurgeEtats(topic, value);
    } else if (topic.startsWith('RAM/aspirateur/etats/')) {
      handleAspirateurEtats(topic, value);
    }
  } catch (err) {
    console.error(`\x1b[31m✗ Erreur traitement message MQTT:\x1b[0m`, err.message);
  }
}

/**
 * Traiter les états du Panneau RAM (valeurs simples)
 */
function handlePanneauEtats(topic, value) {
  console.log(`\x1b[35m[PANNEAU] Topic: ${topic}, Valeur: ${value}\x1b[0m`);
  // console.log(`\x1b[33m[DEBUG] TOPICS.PANNEAU_ETATS.VALVE_GB = ${TOPICS.PANNEAU_ETATS.VALVE_GB}\x1b[0m`);
  // console.log(`\x1b[33m[DEBUG] topic === TOPICS.PANNEAU_ETATS.VALVE_GB ? ${topic === TOPICS.PANNEAU_ETATS.VALVE_GB}\x1b[0m`);
  
  // Convertir en nombre si nécessaire
  const numValue = isNaN(value) ? value : parseFloat(value);
  
  // Mise à jour selon le topic
  switch(topic) {
    case TOPICS.PANNEAU_ETATS.NIV_GB:
      realtimeData.panneau_ram.capteurs.niveau_bassin2 = numValue;
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.NIV_PB:
      realtimeData.panneau_ram.capteurs.niveau_bassin1 = numValue;
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.TMP_PB:
      realtimeData.panneau_ram.capteurs.temperature_bassin1 = numValue;
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_GB:
      console.log(`\x1b[33m[DEBUG] Valve GB reçue: ${numValue}\x1b[0m`);
      realtimeData.panneau_ram.valves[0] = numValue; // Valve 1
      console.log(`\x1b[33m[DEBUG] Valves array: ${JSON.stringify(realtimeData.panneau_ram.valves)}\x1b[0m`);
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_PB:
      realtimeData.panneau_ram.valves[1] = numValue; // Valve 2
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_EC:
      realtimeData.panneau_ram.valves[2] = numValue; // Valve 3
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_EF:
      realtimeData.panneau_ram.valves[3] = numValue; // Valve 4
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_EEC:
      realtimeData.panneau_ram.valves[4] = value === 'on' ? 100 : 0; // Valve 5
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.VALVE_EEF:
      realtimeData.panneau_ram.valves[5] = value === 'on' ? 100 : 0; // Valve 6
      updatePanneauRAMController();
      break;
      
    case TOPICS.PANNEAU_ETATS.POMPE:
      realtimeData.panneau_ram.pompes[0] = value === 'on';
      updatePanneauRAMController();
      break;
      
    default:
      console.log(`\x1b[31m[PANNEAU] Topic non géré: ${topic}\x1b[0m`);
      console.log(`\x1b[31m[PANNEAU] Topics disponibles:\x1b[0m`, Object.values(TOPICS.PANNEAU_ETATS));
  }
  
  console.log(`\x1b[32m[PANNEAU] État mis à jour\x1b[0m`);
}

/**
 * Mettre à jour le controller avec les données du Panneau RAM
 */
function updatePanneauRAMController() {
  realtimeController.updateRealtimeData('panneau_ram', {
    niveau1: realtimeData.panneau_ram.capteurs.niveau_bassin1 || 0,
    niveau2: realtimeData.panneau_ram.capteurs.niveau_bassin2 || 0,
    temp1: realtimeData.panneau_ram.capteurs.temperature_bassin1 || 0,
    valves: realtimeData.panneau_ram.valves,
    pompe: realtimeData.panneau_ram.pompes[0] || false
  });
}

/**
 * Traiter les états du Mélangeur (valeurs simples)
 */
function handleMelangeurEtats(topic, value) {
  console.log(`\x1b[35m[MELANGEUR] Topic: ${topic}, Valeur: ${value}\x1b[0m`);
  
  switch(topic) {
    case TOPICS.MELANGEUR_ETATS.RECETTE_STATUT:
      realtimeData.melangeur.recette_statut = value; // "PROCESSING" ou "FINISHED"
      updateMelangeurController();
      break;
      
    case TOPICS.MELANGEUR_ETATS.MOT_A:
      realtimeData.melangeur.moteur_a = value;
      updateMelangeurController();
      break;
      
    case TOPICS.MELANGEUR_ETATS.MOT_B:
      realtimeData.melangeur.moteur_b = value;
      updateMelangeurController();
      break;
      
    case TOPICS.MELANGEUR_ETATS.MOT_C:
      realtimeData.melangeur.moteur_c = value;
      updateMelangeurController();
      break;
  }
  
  console.log(`\x1b[32m[MELANGEUR] État mis à jour\x1b[0m`);
}

/**
 * Mettre à jour le controller avec les données du Mélangeur
 */
function updateMelangeurController() {
  realtimeController.updateRealtimeData('melangeur', {
    motA: realtimeData.melangeur.moteur_a || 'off',
    motB: realtimeData.melangeur.moteur_b || 'off',
    motC: realtimeData.melangeur.moteur_c || 'off',
    recetteStatut: realtimeData.melangeur.recette_statut || '---'
  });
}

/**
 * Traiter les états du Power Meter (valeurs float)
 */
function handlePowerMeterEtats(topic, value) {
  const floatValue = parseFloat(value);
  
  switch(topic) {
    case TOPICS.POWER_METER_ETATS.VAN:
      realtimeData.power_meter.van = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.VBN:
      realtimeData.power_meter.vbn = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.VAB:
      realtimeData.power_meter.vab = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.IA:
      realtimeData.power_meter.ia = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.IB:
      realtimeData.power_meter.ib = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.KW:
      realtimeData.power_meter.kw = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.KWH:
      realtimeData.power_meter.kwh = floatValue;
      updatePowerMeterController();
      break;
      
    case TOPICS.POWER_METER_ETATS.FP:
      realtimeData.power_meter.fp = floatValue;
      updatePowerMeterController();
      break;
  }
}

/**
 * Mettre à jour le controller avec les données du Power Meter
 */
function updatePowerMeterController() {
  realtimeController.updateRealtimeData('powermeter', {
    Van: realtimeData.power_meter.van || 0,
    Vbn: realtimeData.power_meter.vbn || 0,
    Vab: realtimeData.power_meter.vab || 0,
    Ia: realtimeData.power_meter.ia || 0,
    Ib: realtimeData.power_meter.ib || 0,
    KW: realtimeData.power_meter.kw || 0,
    KWh: realtimeData.power_meter.kwh || 0,
    FP: realtimeData.power_meter.fp || 0
  });
}

/**
 * Traiter les états de la Balance (critère 1.3)
 */
function handleBalanceEtats(topic, value) {
  console.log(`\x1b[35m[BALANCE] Topic: ${topic}, Valeur: ${value}\x1b[0m`);
  
  switch(topic) {
    case TOPICS.BALANCE_ETATS.POIDS:
      realtimeData.balance.poids = parseFloat(value);
      updateBalanceController();
      console.log(`\x1b[32m[BALANCE] Poids mis à jour: ${value}\x1b[0m`);
      break;
      
    case TOPICS.BALANCE_ETATS.TARE:
      realtimeData.balance.tare = parseFloat(value);
      updateBalanceController();
      console.log(`\x1b[32m[BALANCE] Tare mis à jour: ${value}\x1b[0m`);
      break;
      
    case TOPICS.BALANCE_ETATS.UNITE:
      realtimeData.balance.unite = value; // "lb" ou "kg"
      updateBalanceController();
      console.log(`\x1b[32m[BALANCE] Unité mis à jour: ${value}\x1b[0m`);
      break;
  }
}

/**
 * Mettre à jour le controller avec les données de la Balance
 */
function updateBalanceController() {
  realtimeController.updateRealtimeData('balance', {
    poids: realtimeData.balance.poids || 0,
    tare: realtimeData.balance.tare || 0,
    unite: realtimeData.balance.unite || 'kg',
    stable: true
  });
}

/**
 * Traiter les états des Valves de Purge (critère 1.1)
 */
function handleValvesPurgeEtats(topic, value) {
  console.log(`\x1b[35m[VALVES_PURGE] Topic: ${topic}, Valeur: ${value}\x1b[0m`);
  
  const numValue = parseFloat(value);
  
  switch(topic) {
    case TOPICS.VALVES_PURGE_ETATS.OUVERTURE_PB:
      realtimeData.valves_purge.ouverture_pb = numValue;
      console.log(`\x1b[32m[VALVES_PURGE] Ouverture Petit Bassin: ${numValue}%\x1b[0m`);
      break;
      
    case TOPICS.VALVES_PURGE_ETATS.OUVERTURE_GB:
      realtimeData.valves_purge.ouverture_gb = numValue;
      console.log(`\x1b[32m[VALVES_PURGE] Ouverture Gros Bassin: ${numValue}%\x1b[0m`);
      break;
  }
  
  // Mettre à jour realtimeController
  realtimeController.updateRealtimeData('valves_purge', {
    ouverture_pb: realtimeData.valves_purge.ouverture_pb || 0,
    ouverture_gb: realtimeData.valves_purge.ouverture_gb || 0
  });
}

/**
 * Traiter les états des Alarmes (ON ou ACK)
 */
/**
 * Traiter les états de l'Aspirateur
 */
function handleAspirateurEtats(topic, value) {
  console.log(`\x1b[35m[ASPIRATEUR] Topic: ${topic}, Valeur: ${value}\x1b[0m`);
  
  const numValue = isNaN(value) ? value : parseFloat(value);
  
  switch(topic) {
    case TOPICS.ASPIRATEUR_ETATS.SEQUENCE:
      realtimeData.aspiration.sequence = value; // "PROCESSING" ou "FINISHED"
      realtimeData.aspiration.nivA = realtimeData.aspiration.nivA || 0;
      realtimeData.aspiration.nivB = realtimeData.aspiration.nivB || 0;
      realtimeData.aspiration.nivC = realtimeData.aspiration.nivC || 0;
      realtimeController.updateRealtimeData('aspiration', {
        nivA: realtimeData.aspiration.nivA,
        nivB: realtimeData.aspiration.nivB,
        nivC: realtimeData.aspiration.nivC,
        sequence: value
      });
      break;
      
    case TOPICS.ASPIRATEUR_ETATS.NIV_A:
      realtimeData.aspiration.nivA = numValue;
      updateAspirateurNiveaux();
      break;
      
    case TOPICS.ASPIRATEUR_ETATS.NIV_B:
      realtimeData.aspiration.nivB = numValue;
      updateAspirateurNiveaux();
      break;
      
    case TOPICS.ASPIRATEUR_ETATS.NIV_C:
      realtimeData.aspiration.nivC = numValue;
      updateAspirateurNiveaux();
      break;
  }
  
  console.log(`\x1b[32m[ASPIRATEUR] État mis à jour\x1b[0m`);
}

/**
 * Mettre à jour les niveaux de l'aspirateur
 */
function updateAspirateurNiveaux() {
  realtimeController.updateRealtimeData('aspiration', {
    nivA: realtimeData.aspiration.nivA || 0,
    nivB: realtimeData.aspiration.nivB || 0,
    nivC: realtimeData.aspiration.nivC || 0,
    sequence: realtimeData.aspiration.sequence || '---'
  });
}

/**
 * Enregistrer un événement dans le journal
 */
function logEvent(type, severite, userId, username, titre, message, metadata) {
  // Concaténer les infos en un seul champ Info conforme à la structure
  const info = `${titre} | ${message}`;
  
  const query = `
    INSERT INTO journal (Type, UserLogin, ReqTime, Info)
    VALUES (?, ?, NOW(), ?)
  `;
  
  db.query(query, [type, username, info], (err) => {
    if (err) {
      console.error('\x1b[31m✗ Erreur log journal:\x1b[0m', err.message);
    }
  });
}

/**
 * Publier une commande MQTT vers une unité de contrôle (valeur simple conforme au cahier des charges)
 */
function publishCommand(topic, value, callback) {
  if (!isConnected) {
    if (callback) callback(new Error('MQTT non connecté'));
    return;
  }
  
  // Convertir la valeur en string (entier ou "on"/"off")
  const message = value.toString();
  
  mqttClient.publish(topic, message, { qos: 1 }, (err) => {
    if (err) {
      console.error(`\x1b[31m✗ Erreur publication MQTT:\x1b[0m`, err.message);
      if (callback) callback(err);
    } else {
      console.log(`\x1b[32m✓ Commande envoyee:\x1b[0m ${topic} = ${message}`);
      if (callback) callback(null);
    }
  });
}

/**
 * Contrôler une valve du Panneau RAM (conforme au cahier des charges)
 * Valves 1-4: ValveGB, ValvePB, ValveEC, ValveEF (pourcentage 0-100)
 * Valves 5-6: ValveEEC, ValveEEF ("on" ou "off")
 */
function controlValve(valveNum, pourcentage, userId, username, callback) {
  let topic, value;
  
  // Sélectionner le topic selon le numéro de valve
  switch(valveNum) {
    case 1:
      topic = TOPICS.PANNEAU_CMD.VALVE_GB;
      value = pourcentage;
      break;
    case 2:
      topic = TOPICS.PANNEAU_CMD.VALVE_PB;
      value = pourcentage;
      break;
    case 3:
      topic = TOPICS.PANNEAU_CMD.VALVE_EC;
      value = pourcentage;
      break;
    case 4:
      topic = TOPICS.PANNEAU_CMD.VALVE_EF;
      value = pourcentage;
      break;
    case 5:
      topic = TOPICS.PANNEAU_CMD.VALVE_EEC;
      value = pourcentage > 0 ? 'on' : 'off';
      break;
    case 6:
      topic = TOPICS.PANNEAU_CMD.VALVE_EEF;
      value = pourcentage > 0 ? 'on' : 'off';
      break;
    default:
      if (callback) callback(new Error('Numéro de valve invalide'));
      return;
  }
  
  publishCommand(topic, value, (err) => {
    if (!err) {
      // Enregistrer dans le journal
      logEvent('COMMANDE', 'INFO', userId, username,
        `Valve ${valveNum} modifiée`,
        `Valve ${valveNum} réglée à ${pourcentage}%`,
        JSON.stringify({ valve: valveNum, valeur: pourcentage }));
      
      // Mettre à jour le cache local
      realtimeData.panneau_ram.valves[valveNum - 1] = pourcentage;
    }
    if (callback) callback(err);
  });
}

/**
 * Contrôler une pompe du Panneau RAM (conforme au cahier des charges)
 */
function controlPump(pumpNum, state, userId, username, callback) {
  const topic = TOPICS.PANNEAU_CMD.POMPE;
  const value = state ? 'on' : 'off';
  
  publishCommand(topic, value, (err) => {
    if (!err) {
      logEvent('COMMANDE', 'INFO', userId, username,
        `Pompe ${pumpNum} ${state ? 'activée' : 'désactivée'}`,
        `État pompe ${pumpNum}: ${state ? 'ON' : 'OFF'}`,
        JSON.stringify({ pompe: pumpNum, etat: state }));
      
      realtimeData.panneau_ram.pompes[pumpNum - 1] = state;
    }
    if (callback) callback(err);
  });
}

/**
 * Contrôler le mélangeur - moteurs individuels (conforme au cahier des charges)
 */
function controlMelangeur(moteur, state, userId, username, callback) {
  let topic;
  
  // Sélectionner le topic selon le moteur (A, B ou C)
  switch(moteur.toUpperCase()) {
    case 'A':
      topic = TOPICS.MELANGEUR_CMD.MOT_A;
      break;
    case 'B':
      topic = TOPICS.MELANGEUR_CMD.MOT_B;
      break;
    case 'C':
      topic = TOPICS.MELANGEUR_CMD.MOT_C;
      break;
    default:
      if (callback) callback(new Error('Moteur invalide'));
      return;
  }
  
  const value = state ? 'on' : 'off';
  
  publishCommand(topic, value, (err) => {
    if (!err) {
      logEvent('COMMANDE', 'INFO', userId, username,
        `Moteur ${moteur} ${state ? 'activé' : 'désactivé'}`,
        `État moteur ${moteur}: ${state ? 'ON' : 'OFF'}`,
        JSON.stringify({ moteur: moteur, etat: state }));
      
      // Mettre à jour le cache local
      if (moteur === 'A') realtimeData.melangeur.moteur_a = state;
      if (moteur === 'B') realtimeData.melangeur.moteur_b = state;
      if (moteur === 'C') realtimeData.melangeur.moteur_c = state;
    }
    if (callback) callback(err);
  });
}

/**
 * Contrôler le système d'aspiration (conforme au cahier des charges)
 */
function controlAspiration(action, userId, username, callback) {
  const topic = TOPICS.ASPIRATEUR_CMD.FORCE;
  const value = action; // "GO" ou "STOP"
  
  publishCommand(topic, value, (err) => {
    if (!err) {
      logEvent('COMMANDE', 'INFO', userId, username,
        `Aspiration ${action === 'GO' ? 'démarrée' : 'arrêtée'}`,
        `État aspiration: ${action}`,
        JSON.stringify({ action: action }));
      
      realtimeData.aspiration.actif = action === 'GO';
    }
    if (callback) callback(err);
  });
}

/**
 * Récupérer les données en temps réel
 */
function getRealtimeData() {
  return realtimeData;
}

/**
 * Vérifier si MQTT est connecté
 */
function isConnectedMQTT() {
  return isConnected;
}

/**
 * Déconnexion propre du client MQTT
 */
function disconnectMQTT() {
  if (mqttClient) {
    mqttClient.end();
    console.log('\x1b[33m✓ MQTT Deconnexion propre\x1b[0m');
  }
}

/**
 * Abonner aux messages MQTT de la caméra
 */
function subscribeCameraTopics() {
  const cameraService = require('../services/cameraService');
  
  // Topic pour recevoir les snapshots encodés en base64
  mqttClient.subscribe('pfi/camera/snapshot', { qos: 1 }, (err) => {
    if (!err) {
      console.log('Abonné au topic: pfi/camera/snapshot');
    }
  });
  
  // Handler pour les snapshots caméra
  mqttClient.on('message', (topic, message) => {
    if (topic === 'pfi/camera/snapshot') {
      try {
        const data = JSON.parse(message.toString());
        const imageBuffer = Buffer.from(data.image, 'base64');
        cameraService.receiveMQTTSnapshot(imageBuffer, data.format || 'jpeg');
      } catch (err) {
        console.error('Erreur réception snapshot MQTT:', err.message);
      }
    }
  });
}

// Appeler l'abonnement après connexion MQTT
if (mqttClient) {
  mqttClient.on('connect', () => {
    subscribeCameraTopics();
  });
}

module.exports = {
  connectMQTT,
  disconnectMQTT,
  publishCommand,
  controlValve,
  controlPump,
  controlMelangeur,
  controlAspiration,
  getRealtimeData,
  isConnectedMQTT,
  subscribeCameraTopics,
  TOPICS
};
