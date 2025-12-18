/**
 * @file     terminal-base.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     18/11/2025
 * @brief    PFI - Panneau RAM - Script de base pour tous les terminaux
 * @details  Fonctions communes pour l'initialisation et la gestion des terminaux
 */

/**
 * Initialise le terminal xterm.js avec la configuration de base
 * @returns {Object} - { term: Terminal, fitAddon: FitAddon }
 */
function initTerminal() {
  const term = new Terminal({
    theme: {
      background: 'rgba(0, 0, 0, 0)',
      foreground: '#0f0',
      cursor: '#0f0',
      cursorAccent: '#fff'
    },
    fontFamily: 'Courier New',
    fontSize: 16,
    cursorBlink: true,
    cursorStyle: 'block',
    allowTransparency: true
  });

  const fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);
  term.open(document.getElementById('terminal'));
  fitAddon.fit();

  return { term, fitAddon };
}

/**
 * Affiche la bannière de démarrage du terminal
 * @param {Terminal} term - Instance du terminal
 * @param {string} titre - Titre du terminal
 * @param {string} niveau - Niveau d'accès
 * @param {string} username - Nom de l'utilisateur
 */
function afficherBanner(term, titre, niveau, username) {
  // Afficher le header permanent en haut
  const headerBlock = document.getElementById('headerBlock');
  if (headerBlock) {
    const niveauxTextes = {
      1: 'Invité',
      2: 'Opérateur', 
      3: 'Contremaître',
      4: 'Administrateur'
    };
    const niveauTexte = niveauxTextes[niveau] || 'Inconnu';
    headerBlock.innerHTML = `
      <div>PANNEAU RAM - Mode ${niveauTexte} (Niveau ${niveau})</div>
      <div class="level-badge">${username}</div>
    `;
  }
  
  // Bannière simplifiée dans le terminal
  term.writeln(`Session: ${new Date().toLocaleString("fr-CA")}`);
  term.writeln('');
  term.writeln('\x1b[1;36mTape "help" pour la liste des commandes\x1b[0m');
  term.writeln('');
}

/**
 * Gestion des touches du terminal
 * @param {Terminal} term - Instance du terminal
 * @param {string} prompt - Prompt du terminal
 * @param {Function} processCommand - Fonction de traitement des commandes
 * @returns {Object} - État du terminal (command, historyIndex, commandHistory)
 */
function setupKeyHandler(term, prompt, processCommand) {
  let command = '';
  let commandHistory = [];
  let historyIndex = -1;

  term.onKey(e => {
    const key = e.domEvent.key;
    const printable = !e.domEvent.altKey && !e.domEvent.ctrlKey && !e.domEvent.metaKey;

    if (key === 'Enter') {
      playEnterSound();
      term.write('\r\n');
      if (command.trim()) {
        commandHistory.push(command);
        historyIndex = commandHistory.length;
        processCommand(command.trim());
      }
      command = '';
      term.write(prompt);
    } else if (key === 'Backspace') {
      if (command.length > 0) {
        playKeySound();
        command = command.slice(0, -1);
        term.write('\b \b');
      }
    } else if (key === 'ArrowUp') {
      if (historyIndex > 0) {
        historyIndex--;
        // Effacer la ligne actuelle
        term.write('\r' + prompt + ' '.repeat(command.length));
        command = commandHistory[historyIndex];
        term.write('\r' + prompt + command);
      }
    } else if (key === 'ArrowDown') {
      if (historyIndex < commandHistory.length - 1) {
        historyIndex++;
        term.write('\r' + prompt + ' '.repeat(command.length));
        command = commandHistory[historyIndex];
        term.write('\r' + prompt + command);
      } else if (historyIndex === commandHistory.length - 1) {
        historyIndex = commandHistory.length;
        term.write('\r' + prompt + ' '.repeat(command.length));
        command = '';
        term.write('\r' + prompt);
      }
    } else if (printable) {
      playKeySound();
      command += key;
      term.write(key);
    }
  });

  return { command, historyIndex, commandHistory };
}

/**
 * Affiche le panneau de status
 * @param {string} niveau - Niveau d'accès
 */
function afficherStatus(niveau) {
  const statusBlock = document.getElementById('statusBlock');
  if (statusBlock) {
    statusBlock.classList.add('active');
    statusBlock.innerHTML = `
      <h3>ETAT DU SYSTEME</h3>
      <p>Niveau d'accès: ${niveau}</p>
      <p>Valve 1: <span style="color: #f00;">FERMÉE</span></p>
      <p>Valve 2: <span style="color: #f00;">FERMÉE</span></p>
      <p>Pompe 1: <span style="color: #f00;">ARRÊTÉE</span></p>
      <p>Pompe 2: <span style="color: #f00;">ARRÊTÉE</span></p>
      <p>Pression: <span style="color: #0f0;">NORMALE</span></p>
      <p>Température: <span style="color: #0f0;">22°C</span></p>

    `;
  }
}

/**
 * Active/Désactive la caméra
 * @param {boolean} state - true pour activer, false pour désactiver
 */
function toggleCamera(state) {
  const cameraBlock = document.getElementById('cameraBlock');
  if (cameraBlock) {
    if (state) {
      cameraBlock.classList.add('active');
    } else {
      cameraBlock.classList.remove('active');
    }
  }
}

/**
 * Effet glitch périodique
 */
function setupGlitchEffect() {
  setInterval(() => {
    document.getElementById('crt').classList.add('glitch');
    setTimeout(() => document.getElementById('crt').classList.remove('glitch'), 500);
  }, 20000);
}

/**
 * Redimensionnement automatique du terminal
 * @param {FitAddon} fitAddon - Instance du FitAddon
 */
function setupAutoResize(fitAddon) {
  window.addEventListener('resize', () => fitAddon.fit());
}

// Note: La fonction traiterCommande est définie dans terminal-commands.js

/**
 * Configuration complète d'un terminal (fonction tout-en-un)
 * Élimine la duplication de code dans les fichiers .ejs
 * @param {number} niveau - Niveau d'accès de l'utilisateur
 * @param {string} username - Nom de l'utilisateur
 * @param {string} prompt - Prompt du terminal
 */
function setupCompleteTerminal(niveau, username, prompt) {
  // 1. Initialiser le terminal
  const { term, fitAddon } = initTerminal();
  
  // 2. Afficher le header permanent
  const headerBlock = document.getElementById('headerBlock');
  if (headerBlock) {
    const niveauxTextes = {
      1: 'Invité',
      2: 'Opérateur',
      3: 'Contremaître',
      4: 'Administrateur'
    };
    const niveauTexte = niveauxTextes[niveau] || 'Inconnu';
    headerBlock.innerHTML = `
      <div>PANNEAU RAM - Mode ${niveauTexte} (Niveau ${niveau})</div>
      <div class="level-badge">${username}</div>
    `;
  }
  
  // 3. Bannière simplifiée
  term.writeln('\x1b[1;36mTape "help" pour la liste des commandes\x1b[0m');
  term.writeln('');
  
  // 4. Variables pour l'historique
  let command = '';
  let commandHistory = [];
  let historyIndex = -1;
  
  // 5. Afficher le prompt initial
  term.write(prompt);
  
  // 6. Gestion des touches avec support historique et flèches
  term.onKey(e => {
    const key = e.domEvent.key;
    const printable = !e.domEvent.altKey && !e.domEvent.ctrlKey && !e.domEvent.metaKey;

    if (key === 'Enter') {
      playEnterSound();
      term.write('\r\n');
      if (command.trim()) {
        commandHistory.push(command);
        historyIndex = commandHistory.length;
        traiterCommande(term, command.trim(), niveau);
      }
      command = '';
      term.write(prompt);
      term.scrollToBottom();
    } 
    else if (key === 'Backspace') {
      playKeySound();
      if (command.length > 0) {
        command = command.slice(0, -1);
        term.write('\b \b');
      }
    } 
    else if (key === 'ArrowUp') {
      if (historyIndex > 0) {
        historyIndex--;
        term.write('\r\x1b[K');
        term.write(prompt);
        command = commandHistory[historyIndex];
        term.write(command);
      }
    }
    else if (key === 'ArrowDown') {
      if (historyIndex < commandHistory.length - 1) {
        historyIndex++;
        term.write('\r\x1b[K');
        term.write(prompt);
        command = commandHistory[historyIndex];
        term.write(command);
      } else if (historyIndex === commandHistory.length - 1) {
        historyIndex = commandHistory.length;
        term.write('\r\x1b[K');
        term.write(prompt);
        command = '';
      }
    }
    else if (printable && key.length === 1) {
      playKeySound();
      command += key;
      term.write(key);
      term.scrollToBottom();
    }
  });
  
  // 7. Redimensionnement automatique
  setupAutoResize(fitAddon);
  
  // 8. Effet glitch
  setupGlitchEffect();
}
