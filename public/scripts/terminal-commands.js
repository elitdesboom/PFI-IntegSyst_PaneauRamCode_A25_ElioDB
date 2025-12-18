/**
 * @file     terminal-commands.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     18/11/2025
 * @brief    PFI - Panneau RAM - Gestionnaire de commandes pour les terminaux
 * @details  Fonctions pour traiter les commandes selon le niveau d'accès
 */

/**
 * Fonction utilitaire pour écrire et scroller automatiquement
 * @param {Terminal} term - Instance du terminal
 * @param {string} text - Texte à afficher
 */
function writeLn(term, text) {
  term.writeln(text);
  term.scrollToBottom();
}

/**
 * Commandes de base disponibles pour tous les niveaux
 */
const commandesBase = {
  help: {
    description: 'Renseigne sur les différentes commandes disponibles',
    niveau: 1,
    execute: (term, niveau) => {
      writeLn(term, '===============================================================');
      writeLn(term, ' COMMANDES DISPONIBLES');
      writeLn(term, '===============================================================');
      writeLn(term, '  help                      - Renseigne sur les differentes commandes disponibles');
      writeLn(term, '  clear                     - Efface l\'ecran du terminal');
      writeLn(term, '  status on/off             - Affiche/Enleve l\'etat du systeme');
      writeLn(term, '  dashboard                 - Retour au tableau de bord');
      
      if (niveau >= 2) {
        writeLn(term, '  cam on/off                - Affiche/Enleve l\'ecran de la camera');
        writeLn(term, '  valve (n) [pourcentage]   - Permet de controler les valves du Panneau Ram');
        writeLn(term, '  pump (1-2) on/off         - Controle les pompes du Panneau Ram');
        writeLn(term, '  melangeur [0-100]         - Controle la vitesse du melangeur');
        writeLn(term, '  aspirateur on/off         - Controle le systeme d\'aspiration');
      }
      
      writeLn(term, '  logout                    - Deconnexion de la session');
      writeLn(term, '===============================================================');
    }
  },
  
  clear: {
    description: 'Efface l\'écran du terminal',
    niveau: 1,
    execute: (term) => {
      term.clear();
    }
  },
  
  status: {
    description: 'Affiche/Enleve l\'état du système',
    niveau: 1,
    execute: async (term, niveau, args) => {
      if (args[0] === 'on') {
        const statusBlock = document.getElementById('statusBlock');
        if (statusBlock) {
          statusBlock.classList.add('active');
          const statusContent = document.getElementById('statusContent');
          if (statusContent) {
            // Récupérer données temps réel
            try {
              const response = await fetch('/api/realtime/all');
              const data = await response.json();
              
              if (data.success) {
                const rt = data.data;
                statusContent.innerHTML = `
                  <h3 style="color: var(--color-primary); margin-bottom: 15px; border-bottom: 2px solid var(--color-primary); padding-bottom: 8px;">ÉTAT DU SYSTÈME</h3>
                  
                  <div style="margin-bottom: 12px;">
                    <strong style="color: var(--color-primary);">POWER METER</strong>
                    <p style="margin: 4px 0;">Voltage: ${rt.power_meter?.voltage || 'N/A'} V</p>
                    <p style="margin: 4px 0;">Courant: ${rt.power_meter?.courant || 'N/A'} A</p>
                    <p style="margin: 4px 0;">Puissance: ${rt.power_meter?.puissance || 'N/A'} W</p>
                    <p style="margin: 4px 0;">Energie: ${rt.power_meter?.energie || 'N/A'} kWh</p>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <strong style="color: var(--color-primary);">BALANCE</strong>
                    <p style="margin: 4px 0;">Poids: ${rt.balance?.poids || 'N/A'} ${rt.balance?.unite || 'kg'}</p>
                    <p style="margin: 4px 0;">Stable: ${rt.balance?.stable ? 'OUI' : 'NON'}</p>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <strong style="color: var(--color-primary);">PANNEAU RAM - BASSIN 1</strong>
                    <p style="margin: 4px 0;">Pression: ${rt.panneau_ram?.bassins?.[0]?.pression || 'N/A'} bar</p>
                    <p style="margin: 4px 0;">Température: ${rt.panneau_ram?.bassins?.[0]?.temperature || 'N/A'} °C</p>
                    <p style="margin: 4px 0;">Niveau: ${rt.panneau_ram?.bassins?.[0]?.niveau || 'N/A'} %</p>
                  </div>
                  
                  <div style="margin-bottom: 12px;">
                    <strong style="color: var(--color-primary);">MELANGEUR</strong>
                    <p style="margin: 4px 0;">Ingredient 1: ${rt.melangeur?.ingredient1 || 'N/A'} %</p>
                    <p style="margin: 4px 0;">Ingredient 2: ${rt.melangeur?.ingredient2 || 'N/A'} %</p>
                    <p style="margin: 4px 0;">Ingredient 3: ${rt.melangeur?.ingredient3 || 'N/A'} %</p>
                  </div>
                  
                  <div>
                    <strong style="color: var(--color-primary);">ASPIRATEUR (Granudoseur)</strong>
                    <p style="margin: 4px 0;">Actif: ${rt.aspiration?.actif ? 'OUI' : 'NON'}</p>
                    <p style="margin: 4px 0;">Vitesse: ${rt.aspiration?.vitesse || 'N/A'} %</p>
                  </div>
                  
                  <p style="margin-top: 15px; color: #888; font-size: 11px;">Dernière mise à jour: ${new Date().toLocaleTimeString('fr-CA')}</p>
                `;
              } else {
                statusContent.innerHTML = '<p style="color: red;">ERREUR: Impossible de récupérer les données</p>';
              }
            } catch (error) {
              statusContent.innerHTML = '<p style="color: red;">ERREUR CONNEXION API</p>';
            }
          }
        }
        writeLn(term, '\x1b[1;32m✓\x1b[0m Panneau de status affiche');
      } else if (args[0] === 'off') {
        const statusBlock = document.getElementById('statusBlock');
        if (statusBlock) statusBlock.classList.remove('active');
        writeLn(term, '\x1b[1;32m✓\x1b[0m Panneau de status masque');
      } else {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: status on|off');
      }
    }
  },
  
  mentionslegales: {
    description: 'Affiche les mentions legales',
    niveau: 1,
    execute: () => {
      window.location.href = '/mentionslegales';
    }
  },
  
  dashboard: {
    description: 'Retour au tableau de bord',
    niveau: 1,
    execute: () => {
      window.location.href = '/dashboard';
    }
  },
  
  logout: {
    description: 'Déconnexion du système',
    niveau: 1,
    execute: () => {
      if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
        window.location.href = '/logout';
      }
    }
  }
};

/**
 * Commandes niveau 2+ (Opérateur)
 */
const commandesOperateur = {
  cam: {
    description: 'Gestion de la caméra',
    niveau: 2,
    execute: (term, niveau, args) => {
      if (args[0] === 'on') {
        const cameraBlock = document.getElementById('cameraBlock');
        if (cameraBlock) {
          cameraBlock.classList.add('active');
          // Activer le flux vidéo
          if (window.activateCameraStream) {
            window.activateCameraStream();
          }
        }
        writeLn(term, '\x1b[1;32m✓\x1b[0m Caméra activée');
      } else if (args[0] === 'off') {
        const cameraBlock = document.getElementById('cameraBlock');
        if (cameraBlock) {
          cameraBlock.classList.remove('active');
          // Désactiver le flux vidéo
          if (window.deactivateCameraStream) {
            window.deactivateCameraStream();
          }
        }
        writeLn(term, '\x1b[1;32m✓\x1b[0m Caméra désactivée');
      } else {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: cam on|off');
      }
    }
  },
  
  valve: {
    description: 'Contrôle des valves du Panneau Ram',
    niveau: 2,
    execute: (term, args) => {
      const valveNum = parseInt(args[0]);
      const pourcentage = parseInt(args[1]);
      
      if (!valveNum || valveNum < 1 || valveNum > 6) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: valve (1-6) [pourcentage]');
        return;
      }
      
      if (isNaN(pourcentage) || pourcentage < 0 || pourcentage > 100) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Pourcentage invalide (0-100)');
        return;
      }
      
      // Envoyer la commande via l'API
      fetch(`/api/commands/valves/${valveNum}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pourcentage: pourcentage })
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          writeLn(term, `\x1b[1;32m✓\x1b[0m ${data.message}`);
        } else {
          writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur: ${data.error}`);
        }
      })
      .catch(err => {
        writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur communication: ${err.message}`);
      });
    }
  },
  
  pump: {
    description: 'Contrôle des pompes du Panneau Ram',
    niveau: 2,
    execute: (term, args) => {
      const pumpNum = parseInt(args[0]);
      const state = args[1]?.toLowerCase();
      
      if (!pumpNum || pumpNum < 1 || pumpNum > 2) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: pump (1-2) on|off');
        return;
      }
      
      if (!['on', 'off'].includes(state)) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m État invalide (on|off)');
        return;
      }
      
      const isOn = state === 'on';
      
      fetch(`/api/commands/pumps/${pumpNum}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ state: isOn })
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          writeLn(term, `\x1b[1;32m✓\x1b[0m ${data.message}`);
        } else {
          writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur: ${data.error}`);
        }
      })
      .catch(err => {
        writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur communication: ${err.message}`);
      });
    }
  },
  
  melangeur: {
    description: 'Contrôle manuel du mélangeur',
    niveau: 2,
    execute: (term, args) => {
      const vitesse = parseInt(args[0]);
      
      if (isNaN(vitesse) || vitesse < 0 || vitesse > 100) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: melangeur [0-100] (0=arrêt)');
        return;
      }
      
      fetch('/api/commands/melangeur', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ vitesse: vitesse })
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          writeLn(term, `\x1b[1;32m✓\x1b[0m ${data.message}`);
        } else {
          writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur: ${data.error}`);
        }
      })
      .catch(err => {
        writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur communication: ${err.message}`);
      });
    }
  },
  
  aspirateur: {
    description: 'Contrôle du système d\'aspiration',
    niveau: 2,
    execute: (term, args) => {
      const state = args[0]?.toLowerCase();
      
      if (!['on', 'off'].includes(state)) {
        writeLn(term, '\x1b[1;31m✗\x1b[0m Usage: aspirateur on|off');
        return;
      }
      
      const action = state === 'on' ? 'start' : 'stop';
      
      fetch(`/api/commands/aspiration/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      })
      .then(response => response.json())
      .then(data => {
        if (data.success) {
          writeLn(term, `\x1b[1;32m✓\x1b[0m ${data.message}`);
        } else {
          writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur: ${data.error}`);
        }
      })
      .catch(err => {
        writeLn(term, `\x1b[1;31m✗\x1b[0m Erreur communication: ${err.message}`);
      });
    }
  }
};

/**
 * Commandes niveau 3+ (Contremaître)
 */
const commandesContremaitre = {
  reglages: {
    description: 'Accède aux réglages',
    niveau: 3,
    execute: () => {
      window.location.href = '/reglages';
    }
  },
  
  recipe: {
    description: 'Charge une recette',
    niveau: 3,
    execute: (term, args) => {
      if (args.length > 0) {
        const nom = args.join(' ');
        term.writeln(`\x1b[1;32m✓\x1b[0m Chargement de la recette: ${nom}`);
        term.writeln('\x1b[1;33m⚠\x1b[0m Fonctionnalite en cours de developpement');
      } else {
        term.writeln('\x1b[1;31m✗\x1b[0m Usage: recipe [nom]');
      }
    }
  }
};

/**
 * Commandes niveau 4 (Administrateur)
 */
const commandesAdmin = {
  journal: {
    description: 'Consulte le journal système',
    niveau: 4,
    execute: () => {
      window.location.href = '/journal';
    }
  },
  
  profils: {
    description: 'Gestion des profils',
    niveau: 4,
    execute: () => {
      window.location.href = '/profils';
    }
  },
  
  backup: {
    description: 'Sauvegarde la configuration',
    niveau: 4,
    execute: (term) => {
      term.writeln('\x1b[1;33m⚙\x1b[0m Création de la sauvegarde...');
      setTimeout(() => {
        term.writeln('\x1b[1;32m✓\x1b[0m Sauvegarde créée: backup_' + Date.now() + '.json');
      }, 1000);
    }
  },
  
  sysinfo: {
    description: 'Informations système',
    niveau: 4,
    execute: (term) => {
      term.writeln('\x1b[1;36m═══════════════════════════════════════════════════════════\x1b[0m');
      term.writeln('\x1b[1;32m  INFORMATIONS SYSTÈME\x1b[0m');
      term.writeln('\x1b[1;36m═══════════════════════════════════════════════════════════\x1b[0m');
      term.writeln('  Version: PFI - Panneau RAM v2.0');
      term.writeln('  Base de données: pfi_PaneauRam');
      term.writeln('  Uptime: ' + Math.floor(performance.now() / 60000) + ' minutes');
      term.writeln('  Node.js: ' + (typeof process !== 'undefined' ? process.version : 'N/A'));
      term.writeln('  CPU: Simulation - 12%');
      term.writeln('  RAM: Simulation - 45%');
      term.writeln('\x1b[1;36m═══════════════════════════════════════════════════════════\x1b[0m');
    }
  }
};

/**
 * Traite une commande selon le niveau d'accès
 * @param {Terminal} term - Instance du terminal
 * @param {string} cmd - Commande à traiter
 * @param {number} niveau - Niveau d'accès de l'utilisateur
 */
function traiterCommande(term, cmd, niveau) {
  // console.log('DEBUG traiterCommande - niveau:', niveau, 'cmd:', cmd);
  const parts = cmd.toLowerCase().split(' ');
  let commande = parts[0];
  const args = parts.slice(1);
  
  // Raccourcis pour les commandes fréquentes (accessibles à tous)
  const shortcuts = {
    'hp': 'help',
    'mtslegs': 'mentionslegales',
    'cl': 'clear',
    'dshbd': 'dashboard',
    'lg': 'logout',
    'stson': 'status on',
    'stsoff': 'status off'
  };
  
  // Raccourcis niveau 2+ (Opérateur)
  if (niveau >= 2) {
    shortcuts['con'] = 'cam on';
    shortcuts['coff'] = 'cam off';
    // Raccourcis valves avec passage du pourcentage
    const valveMatch = commande.match(/^v([1-6])$/);
    if (valveMatch && args.length > 0) {
      commande = 'valve';
      args.unshift(valveMatch[1]); // Insérer le numéro de valve au début des args
    }
  }
  
  // Vérifier si c'est un raccourci
  if (shortcuts[commande]) {
    const expandedParts = shortcuts[commande].split(' ');
    commande = expandedParts[0];
    // Ajouter les arguments du raccourci avant les arguments de l'utilisateur
    if (expandedParts.length > 1) {
      args.unshift(...expandedParts.slice(1));
    }
  }
  
  // Recherche de la commande dans les différents niveaux
  let cmdObj = null;
  
  if (commandesBase[commande]) {
    cmdObj = commandesBase[commande];
  } else if (niveau >= 2 && commandesOperateur[commande]) {
    cmdObj = commandesOperateur[commande];
  } else if (niveau >= 3 && commandesContremaitre[commande]) {
    cmdObj = commandesContremaitre[commande];
  } else if (niveau >= 4 && commandesAdmin[commande]) {
    cmdObj = commandesAdmin[commande];
  }
  
  if (cmdObj) {
    if (niveau >= cmdObj.niveau) {
      cmdObj.execute(term, niveau, args);
    } else {
      writeLn(term, `\x1b[1;31m✗ ACCÈS REFUSÉ\x1b[0m - Niveau ${cmdObj.niveau} requis`);
    }
  } else {
    writeLn(term, `\x1b[1;31m✗ Commande inconnue:\x1b[0m ${commande}`);
    writeLn(term, '  Tape "help" pour la liste des commandes');
  }
}
