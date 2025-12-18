/**
 * @file     constants.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     06/12/2025
 * @brief    PFI - Panneau RAM - Constantes centralisées du système
 * @details  Évite la duplication et facilite la maintenance
 */

/**
 * Niveaux d'utilisateur selon cahier des charges PFI
 */
const USER_LEVELS = {
  INVITE: 1,
  OPERATEUR: 2,
  CONTREMAITRE: 3,
  ADMINISTRATEUR: 4
};

const USER_LEVEL_NAMES = {
  1: 'Invité',
  2: 'Opérateur',
  3: 'Contremaître',
  4: 'Administrateur'
};

/**
 * Types d'événements journalisés
 */
const EVENT_TYPES = {
  COMMANDE: 'COMMANDE',
  ALARME: 'ALARME',
  CONNEXION: 'CONNEXION',
  DECONNEXION: 'DECONNEXION',
  MODIFICATION: 'MODIFICATION',
  SYSTEME: 'SYSTEME',
  RECETTE: 'RECETTE'
};

/**
 * Niveaux de sévérité des événements
 */
const SEVERITY_LEVELS = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
  CRITICAL: 'CRITICAL'
};

/**
 * Limites des composants physiques
 */
const COMPONENT_LIMITS = {
  VALVES: {
    MIN_ID: 1,
    MAX_ID: 4,
    MIN_PERCENTAGE: 0,
    MAX_PERCENTAGE: 100
  },
  PUMPS: {
    MIN_ID: 1,
    MAX_ID: 2
  },
  INGREDIENTS: {
    MIN_QTY: 0,
    MAX_QTY: 1000,
    COUNT: 3
  },
  TEMPERATURE: {
    MIN: 0,
    MAX: 100
  },
  PRESSURE: {
    MIN: 0,
    MAX: 10
  },
  LEVEL: {
    MIN: 0,
    MAX: 100
  }
};

/**
 * Configuration des sessions
 */
const SESSION_CONFIG = {
  TIMEOUT_MS: 30 * 60 * 1000,
  COOKIE_NAME: 'pfi-panneauram-session',
  SECRET: 'pfi-panneauram-secret-key-2025-eliot-db'
};

/**
 * Limites de validation
 */
const VALIDATION_LIMITS = {
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 20,
    PATTERN: /^[a-zA-Z0-9_]+$/
  },
  PASSWORD: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 50
  },
  RECIPE_NAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 50
  }
};

/**
 * Topics MQTT pour les 6 unités
 */
const MQTT_TOPICS = {
  PANNEAU_RAM: {
    COMMAND: 'pfi/panneau_ram/command',
    STATUS: 'pfi/panneau_ram/status',
    ALARM: 'pfi/panneau_ram/alarm'
  },
  MELANGEUR: {
    COMMAND: 'pfi/melangeur/command',
    STATUS: 'pfi/melangeur/status'
  },
  BALANCE: {
    STATUS: 'pfi/balance/status'
  },
  POWER_METER: {
    STATUS: 'pfi/powermeter/status'
  },
  VALVES_PURGE: {
    COMMAND: 'pfi/valves_purge/command',
    STATUS: 'pfi/valves_purge/status'
  },
  ASPIRATION: {
    COMMAND: 'pfi/aspiration/command',
    STATUS: 'pfi/aspiration/status'
  }
};

/**
 * Messages d'erreur standardisés
 */
const ERROR_MESSAGES = {
  AUTH: {
    NOT_AUTHENTICATED: 'Non authentifié',
    INVALID_CREDENTIALS: 'Identifiants invalides',
    INSUFFICIENT_LEVEL: 'Niveau d\'accès insuffisant',
    SESSION_TIMEOUT: 'Session expirée par inactivité'
  },
  VALIDATION: {
    INVALID_VALVE_ID: 'ID de valve invalide (1-4)',
    INVALID_PUMP_ID: 'ID de pompe invalide (1-2)',
    INVALID_PERCENTAGE: 'Pourcentage invalide (0-100)',
    INVALID_USERNAME: 'Username invalide',
    INVALID_PASSWORD: 'Password invalide',
    INVALID_DATE: 'Format de date invalide',
    INVALID_DATE_RANGE: 'Plage de dates invalide'
  },
  DATABASE: {
    CONNECTION_ERROR: 'Erreur de connexion base de données',
    QUERY_ERROR: 'Erreur lors de la requête',
    NOT_FOUND: 'Élément introuvable',
    DUPLICATE_ENTRY: 'Élément déjà existant'
  },
  MQTT: {
    CONNECTION_ERROR: 'Erreur connexion MQTT',
    PUBLISH_ERROR: 'Erreur publication MQTT',
    TIMEOUT: 'Timeout MQTT'
  }
};

/**
 * Messages de succès standardisés
 */
const SUCCESS_MESSAGES = {
  AUTH: {
    LOGIN: 'Connexion réussie',
    LOGOUT: 'Déconnexion réussie'
  },
  COMMAND: {
    VALVE_CONTROLLED: 'Valve contrôlée avec succès',
    PUMP_CONTROLLED: 'Pompe contrôlée avec succès',
    CAMERA_TOGGLED: 'Caméra basculée avec succès'
  },
  RECIPE: {
    CREATED: 'Recette créée avec succès',
    EXECUTED: 'Recette exécutée avec succès',
    DELETED: 'Recette supprimée avec succès'
  },
  USER: {
    CREATED: 'Utilisateur créé avec succès',
    UPDATED: 'Utilisateur modifié avec succès',
    DELETED: 'Utilisateur supprimé avec succès'
  },
  ALARM: {
    ACKNOWLEDGED: 'Alarme reconnue',
    ALL_ACKNOWLEDGED: 'Toutes les alarmes reconnues'
  }
};

/**
 * Configuration de cache
 */
const CACHE_CONFIG = {
  REALTIME_DATA_TTL: 5000,
  SETTINGS_TTL: 60000,
  USERS_TTL: 30000
};

/**
 * Limites de requêtes
 */
const QUERY_LIMITS = {
  DEFAULT_LIMIT: 100,
  MAX_LIMIT: 1000,
  JOURNAL_DEFAULT: 100,
  EVENTS_DEFAULT: 50
};

module.exports = {
  USER_LEVELS,
  USER_LEVEL_NAMES,
  EVENT_TYPES,
  SEVERITY_LEVELS,
  COMPONENT_LIMITS,
  SESSION_CONFIG,
  VALIDATION_LIMITS,
  MQTT_TOPICS,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  CACHE_CONFIG,
  QUERY_LIMITS
};
