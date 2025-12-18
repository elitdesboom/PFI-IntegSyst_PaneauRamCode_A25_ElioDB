-- ========================================================================
-- Script CONFORME au cahier des charges PFI - Panneau RAM
-- Auteur: Eliott Desbordes-Boom
-- Date: 12/12/2025
-- Description: Base de donnees respectant EXACTEMENT les annexes du cmdpfi.txt
-- ========================================================================

DROP DATABASE IF EXISTS pfi;
CREATE DATABASE pfi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pfi;

-- ========================================================================
-- TABLE: paneauram (Utilisateurs)
-- Conforme aux specifications (pas de changement necessaire)
-- ========================================================================
CREATE TABLE paneauram (
  ID tinyint(1) unsigned NOT NULL AUTO_INCREMENT,
  Nom varchar(50) NOT NULL,
  MDP varchar(255) NOT NULL,
  NivAcces tinyint(1) unsigned NOT NULL,
  TxtPerm text DEFAULT NULL,
  PRIMARY KEY (ID),
  UNIQUE KEY idx_nom (Nom)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO paneauram (ID, Nom, MDP, NivAcces, TxtPerm) VALUES
(1, 'admin', 'admin', 4, 'Administrateur Systeme'),
(2, 'contremaitre', 'contremaitre', 3, 'Contremaitre Production'),
(3, 'operateur', 'operateur', 2, 'Operateur Principal'),
(4, 'invite', 'invite', 1, 'Invite Consultation');

-- ========================================================================
-- TABLE: journal (Journal de bord - CONFORME ANNEXE I du cmdpfi.txt)
-- Structure EXACTE specifiee dans le cahier des charges:
-- - LogID: Identifiant entree journal (cle primaire)
-- - Type: "LOG_CMD" ou "LOG_ALARME"
-- - UserLogin: Login de l'utilisateur
-- - ReqTime: Date/heure de la demande ou apparition alarme
-- - Info: Information concatenee (type commande/alarme + details)
-- ========================================================================
CREATE TABLE journal (
  LogID int(11) unsigned NOT NULL AUTO_INCREMENT,
  Type varchar(20) NOT NULL COMMENT 'LOG_CMD ou LOG_ALARME',
  UserLogin varchar(50) DEFAULT NULL,
  ReqTime datetime NOT NULL,
  Info text NOT NULL COMMENT 'Details commande ou alarme + DATETIME reconnaissance',
  PRIMARY KEY (LogID),
  KEY idx_type (Type),
  KEY idx_reqtime (ReqTime),
  KEY idx_userlogin (UserLogin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Pas d'INSERT pour journal - demarre vide comme demande

-- ========================================================================
-- TABLE: alarmes (Alarmes actives du systeme)
-- ========================================================================
CREATE TABLE alarmes (
  id int(11) unsigned NOT NULL AUTO_INCREMENT,
  timestamp datetime NOT NULL DEFAULT current_timestamp(),
  type varchar(50) NOT NULL,
  severite varchar(20) NOT NULL,
  source varchar(100) NOT NULL,
  titre varchar(255) NOT NULL,
  description text NOT NULL,
  valeur_actuelle float DEFAULT NULL,
  valeur_seuil float DEFAULT NULL,
  unite varchar(20) DEFAULT NULL,
  active tinyint(1) NOT NULL DEFAULT 1,
  reconnu tinyint(1) NOT NULL DEFAULT 0,
  reconnu_par tinyint(1) unsigned DEFAULT NULL,
  reconnu_timestamp datetime DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_active (active),
  KEY idx_severite (severite),
  KEY fk_reconnu_par (reconnu_par),
  CONSTRAINT fk_alarmes_utilisateur FOREIGN KEY (reconnu_par) REFERENCES paneauram (ID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exemples d'alarmes pour test
INSERT INTO alarmes (type, severite, source, titre, description, valeur_actuelle, valeur_seuil, unite, active, reconnu) VALUES
('ALR_GB_OVF', 'CRITICAL', 'RAM/alarmes/etats/ALR_GB_OVF', 'Debordement du gros bassin', 'Debordement detecte sur le gros bassin', 100.0, 95.0, '%', 0, 1),
('ALR_PB_NIV_MAX', 'WARNING', 'RAM/alarmes/etats/ALR_PB_NIV_MAX', 'Niveau max petit bassin', 'Niveau maximum du petit bassin franchi', 92.0, 90.0, '%', 1, 0);

-- ========================================================================
-- TABLE: reglages (Parametres systeme et seuils)
-- Conforme aux topics MQTT de l'annexe I (NivLhGB, TgNivGB, TrNivGB, etc.)
-- ========================================================================
CREATE TABLE reglages (
  id int(11) unsigned NOT NULL AUTO_INCREMENT,
  categorie varchar(50) NOT NULL,
  parametre varchar(100) NOT NULL,
  valeur varchar(255) NOT NULL,
  unite varchar(20) DEFAULT NULL,
  description text DEFAULT NULL,
  modifie_par tinyint(1) unsigned DEFAULT NULL,
  modifie_timestamp datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (id),
  UNIQUE KEY unique_parametre (categorie, parametre),
  KEY fk_modifie_par (modifie_par),
  CONSTRAINT fk_reglages_utilisateur FOREIGN KEY (modifie_par) REFERENCES paneauram (ID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reglages alarmes conformes aux topics MQTT (RAM/alarmes/cmd/*)
INSERT INTO reglages (categorie, parametre, valeur, unite, description, modifie_par) VALUES
-- Alarmes Gros Bassin (conforme annexe)
('ALARMES', 'NivLhGB', '95', '%', 'Niveau seuil haut gros bassin (RAM/alarmes/cmd/NivLhGB)', 1),
('ALARMES', 'TgNivGB', '5', 'seconde', 'Temps garde niveau gros bassin (RAM/alarmes/cmd/TgNivGB)', 1),
('ALARMES', 'TrNivGB', '3', 'seconde', 'Temps retard niveau gros bassin (RAM/alarmes/cmd/TrNivGB)', 1),
-- Alarmes Petit Bassin (conforme annexe)
('ALARMES', 'NivLhPB', '90', '%', 'Niveau seuil haut petit bassin (RAM/alarmes/cmd/NivLhPB)', 1),
('ALARMES', 'TgNivPB', '5', 'seconde', 'Temps garde niveau petit bassin (RAM/alarmes/cmd/TgNivPB)', 1),
('ALARMES', 'TrNivPB', '3', 'seconde', 'Temps retard niveau petit bassin (RAM/alarmes/cmd/TrNivPB)', 1),
-- Seuils temperature/pression
('SEUILS', 'temp_max_bassinPB', '100', 'C', 'Temperature maximale petit bassin', 1),
('SEUILS', 'niveau_min_bassinGB', '5', '%', 'Niveau minimal gros bassin', 1),
('SEUILS', 'niveau_min_bassinPB', '5', '%', 'Niveau minimal petit bassin', 1),
-- Configuration reseau (conforme annexe VIII)
('RESEAU', 'mqtt_broker', 'localhost', NULL, 'Adresse broker MQTT (port 1883)', 1),
('RESEAU', 'mqtt_port', '1883', NULL, 'Port du broker MQTT', 1),
('RESEAU', 'camera_ip', '172.17.15.110', NULL, 'Adresse IP camera (annexe VIII)', 1),
('RESEAU', 'rpi_ram_ip', '172.17.15.91', NULL, 'Adresse IP Raspberry Pi RAM', 1),
('RESEAU', 'rpi_powermeter_ip', '172.17.15.92', NULL, 'Adresse IP Raspberry Pi Power Meter', 1),
('RESEAU', 'rpi_melangeur_ip', '172.17.15.93', NULL, 'Adresse IP Raspberry Pi Melangeur', 1),
('RESEAU', 'rpi_balance_ip', '172.17.15.94', NULL, 'Adresse IP Raspberry Pi Balance', 1),
('RESEAU', 'rpi_aspirateur_ip', '172.17.15.95', NULL, 'Adresse IP Raspberry Pi Aspirateur', 1),
-- Parametres systeme
('SYSTEME', 'mode_auto', 'auto', NULL, 'Mode automatique ou manuel (RAM/panneau/cmd/Mode)', 2),
('SYSTEME', 'interval_refresh', '2000', 'ms', 'Intervalle rafraichissement donnees temps reel', 1),
-- Consignes mode automatique (conforme topics MQTT)
('CONSIGNES', 'ConsNivGB', '50', '%', 'Consigne niveau gros bassin (RAM/panneau/cmd/ConsNivGB)', 2),
('CONSIGNES', 'ConsNivPB', '50', '%', 'Consigne niveau petit bassin (RAM/panneau/cmd/ConsNivPB)', 2),
('CONSIGNES', 'ConsTmpPB', '22', 'C', 'Consigne temperature petit bassin (RAM/panneau/cmd/ConsTmpPB)', 2);

-- ========================================================================
-- TABLE: calibration_history (Historique des calibrations)
-- ========================================================================
CREATE TABLE calibration_history (
  id int(11) unsigned NOT NULL AUTO_INCREMENT,
  timestamp datetime NOT NULL DEFAULT current_timestamp(),
  capteur varchar(100) NOT NULL,
  type_capteur varchar(50) NOT NULL,
  valeur_avant float DEFAULT NULL,
  valeur_apres float DEFAULT NULL,
  `offset` float DEFAULT NULL,
  utilisateur_id tinyint(1) unsigned DEFAULT NULL,
  notes text DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_capteur (capteur),
  KEY fk_calibration_utilisateur (utilisateur_id),
  CONSTRAINT fk_calibration_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES paneauram (ID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historique vide au demarrage

-- ========================================================================
-- TABLE: recettes (Recettes de melange - conforme section melangeur)
-- Commande MQTT: RAM/melangeur/cmd/recette avec format "grammeA-grammeB-grammeC"
-- ========================================================================
CREATE TABLE recettes (
  id int(11) unsigned NOT NULL AUTO_INCREMENT,
  nom varchar(100) NOT NULL,
  description text DEFAULT NULL,
  ingredient_a int(11) NOT NULL COMMENT 'Poids ingredient A en grammes',
  ingredient_b int(11) NOT NULL COMMENT 'Poids ingredient B en grammes',
  ingredient_c int(11) NOT NULL COMMENT 'Poids ingredient C en grammes',
  cree_par tinyint(1) unsigned DEFAULT NULL,
  cree_timestamp datetime DEFAULT current_timestamp(),
  PRIMARY KEY (id),
  UNIQUE KEY unique_nom (nom),
  KEY fk_recette_utilisateur (cree_par),
  CONSTRAINT fk_recette_utilisateur FOREIGN KEY (cree_par) REFERENCES paneauram (ID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exemples de recettes (format conforme MQTT: ingredient_a-ingredient_b-ingredient_c)
INSERT INTO recettes (nom, description, ingredient_a, ingredient_b, ingredient_c, cree_par) VALUES
('Melange Standard', 'Recette equilibree 100-100-100g', 100, 100, 100, 2),
('Melange Riche A', 'Concentration ingredient A 200-50-50g', 200, 50, 50, 2),
('Melange Test', 'Recette test 50-75-25g', 50, 75, 25, 3);

-- ========================================================================
-- VERIFICATIONS ET RESUME
-- ========================================================================
SELECT 'BASE DE DONNEES CONFORME AU CAHIER DES CHARGES' AS Statut;
SELECT 
  'Utilisateurs:' AS Table_Info, COUNT(*) AS Lignes FROM paneauram
UNION ALL
SELECT 'Journal (vide):', COUNT(*) FROM journal
UNION ALL
SELECT 'Alarmes:', COUNT(*) FROM alarmes
UNION ALL
SELECT 'Reglages:', COUNT(*) FROM reglages
UNION ALL
SELECT 'Calibrations (vide):', COUNT(*) FROM calibration_history
UNION ALL
SELECT 'Recettes:', COUNT(*) FROM recettes;

-- ========================================================================
-- NOTES IMPORTANTES POUR L'IMPLEMENTATION
-- ========================================================================
-- 1. Table journal: Conforme annexe I avec colonnes LogID, Type, UserLogin, ReqTime, Info
-- 2. Champ Info du journal doit contenir:
--    - Pour LOG_ALARME: Type alarme + niveau + DATETIME reconnaissance
--    - Pour LOG_CMD: Type commande + niveau demande
-- 3. Topics MQTT implementes dans table reglages (NivLhGB, TgNivGB, etc.)
-- 4. Adresses IP des Raspberry Pi stockees dans reglages (annexe VIII)
-- 5. Format recettes MQTT: "grammeA-grammeB-grammeC"
-- 6. Alarmes MQTT avec retained=true (annexe I)
-- ========================================================================
