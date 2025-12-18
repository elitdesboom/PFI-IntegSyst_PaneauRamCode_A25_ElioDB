/**
  * @file     server.js
  * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
  * @version  5.0
  * @date     29/11/2025
  * @brief    PFI - Panneau RAM - Serveur Node.js avec architecture MVC simplifiée
  * @details  Architecture MVC avec 3 fichiers de routes consolidés:
  *           - routes/index.js (auth, dashboard, mentions légales, 404)
  *           - routes/terminals.js (tous les terminaux selon niveaux)
  *           - routes/api.js (API RESTful pour commandes)
  */

const PORT = 8080;
const express = require('express');
const app = express();
const bodyParser = require('body-parser');

// Configuration de l'application
app.set('view engine', 'ejs');
app.set('views', './views');
app.use(express.static('./public'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// Configuration de la session
const sessionConfig = require('./config/session');
app.use(sessionConfig);

// Configuration de la base de données
const db = require('./config/database');
app.locals.db = db;

// Configuration MQTT (communication avec Raspberry Pi)
const mqttClient = require('./config/mqtt');
app.locals.mqttClient = mqttClient;


// ========================================================================
// MIDDLEWARE GLOBAL
// ========================================================================
const { checkSessionTimeout } = require('./middleware/authMiddleware');
app.use(checkSessionTimeout);

// ========================================================================
// IMPORTATION DES ROUTES CONSOLIDÉES
// ========================================================================
const mainRoutes = require('./routes/index');
const terminalRoutes = require('./routes/terminals');
const apiRoutes = require('./routes/api');
const profilsRoutes = require('./routes/profils');
const recipesRoutes = require('./routes/recipes');
const reportsRoutes = require('./routes/reports');
const cameraRoutes = require('./routes/cam');

// ========================================================================
// UTILISATION DES ROUTES
// ========================================================================

// Route racine - Redirection intelligente
app.get('/', (req, res) => {
  if (req.session.user && req.session.user.id) {
    return res.redirect('/dashboard');
  }
  res.redirect('/login');
});

// Routes terminaux (AVANT les routes principales pour éviter les conflits)
app.use('/terminal', terminalRoutes);

// Routes API
app.use('/api', apiRoutes);

// Routes caméra
app.use('/api/camera', cameraRoutes);

// Routes profils (Admin uniquement)
app.use('/profils', profilsRoutes);

// Routes recettes (Opérateur+)
app.use('/recettes', recipesRoutes);

// Routes rapports (Contremaître+)
app.use('/rapports', reportsRoutes);

// Routes principales (auth, dashboard, mentions légales)
app.use('/', mainRoutes);

// ========================================================================
// GESTIONNAIRE 404 - PAGE INTROUVABLE
// ========================================================================
app.use((req, res, next) => {
  // Si c'est une route API, retourner JSON
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ 
      success: false, 
      error: 'Route API non trouvée: ' + req.path 
    });
  }
  
  // Pour les pages HTML, render la page 404
  if (!req.url.match(/\.(js|css|png|jpg|ico|woff|woff2|ttf)$/)) {
    console.log(`[404] Page non trouvée: ${req.originalUrl}`);
  }
  res.status(404).render('pages/404', { 
    originalUrl: req.originalUrl 
  });
});

// ========================================================================
// GESTIONNAIRE D'ERREURS GLOBAL
// ========================================================================
app.use((err, req, res, next) => {
  // Logger seulement les vraies erreurs, pas les 404
  if (err.status !== 404) {
    console.error('Erreur serveur:', err.message || err);
  }
  res.status(500).send(`
    <html>
      <head>
        <title>Erreur 500</title>
        <style>
          body { 
            background: #000; 
            color: #f00; 
            font-family: 'Courier New', monospace; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            height: 100vh; 
            text-align: center;
          }
          h1 { font-size: 72px; text-shadow: 0 0 20px #f00; }
          a { color: #0f0; text-decoration: none; border: 2px solid #0f0; padding: 10px 20px; display: inline-block; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div>
          <h1>500</h1>
          <p>ERREUR INTERNE DU SERVEUR</p>
          <a href="/dashboard">RETOUR AU TABLEAU DE BORD</a>
        </div>
      </body>
    </html>
  `);
});

// ========================================================================
// DEMARRAGE DU SERVEUR
// ========================================================================
const server = app.listen(PORT, '0.0.0.0', () => {
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  let localIP = 'localhost';
  
  // Trouver l'adresse IP locale (Wi-Fi ou Ethernet)
  for (const interfaceName in networkInterfaces) {
    const interfaces = networkInterfaces[interfaceName];
    for (const iface of interfaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIP = iface.address;
        break;
      }
    }
  }
  
  console.log('========================================');
  console.log('  PFI - PANNEAU RAM - SUPERVISEUR');
  console.log('========================================');
  console.log(`Serveur demarre sur le port ${PORT}`);
  console.log(`URL locale: http://localhost:${PORT}`);
  console.log(`URL reseau: http://${localIP}:${PORT}`);
  console.log('');
  console.log('Niveaux d\'acces:');
  console.log('  1 - Invite: Consultation uniquement');
  console.log('  2 - Operateur: + Commandes + Camera');
  console.log('  3 - Contremaitre: + Reglages');
  console.log('  4 - Administrateur: + Journaux + Profils');
  console.log('========================================');
  
  // Initialiser la connexion MQTT
  mqttClient.connectMQTT();
});

// Gestion de l'arrêt propre du serveur
process.on('SIGINT', () => {
  console.log('\n\nArret du serveur...');
  mqttClient.disconnectMQTT();
  process.exit(0);
});

module.exports = { db };