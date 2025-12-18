/**
 * @file     database.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Configuration de la base de données MySQL
 */

const mysql = require('mysql');

// Configuration de la connexion à la base de données MariaDB
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'pfi'
});

// Connexion à la base de données
connection.connect(err => {
  if (err) {
    console.error('Erreur de connexion à MariaDB:', err.message);
    throw err;
  }
  console.log('Connecte a MariaDB - Base de donnees: pfi');
});

// Gestion de la déconnexion propre
process.on('SIGINT', () => {
  connection.end(err => {
    if (err) {
      console.error('Erreur lors de la fermeture de la connexion:', err.message);
    } else {
      console.log('Connexion a la base de donnees fermee.');
    }
    process.exit(0);
  });
});

module.exports = connection;
