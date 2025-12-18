/**
 * @file     session.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Configuration des sessions utilisateur
 */

const session = require('cookie-session');

// Configuration de la session
const sessionConfig = session({
  name: 'pfi-panneauram-session',
  secret: 'pfi-panneauram-secret-key-2025-eliot-db',
  maxAge: 24 * 60 * 60 * 1000, // 24 heures
  httpOnly: true,
  secure: false, // Mettre à true en production avec HTTPS
  sameSite: 'lax'
});

module.exports = sessionConfig;
