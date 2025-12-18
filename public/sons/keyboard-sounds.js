/**
 * @file     keyboard-sounds.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1
 * @date     18/11/2025
 * @brief    PFI - Panneau RAM - Sons de clavier pour le terminal
 */

const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// Son de clic de touche (bruit blanc court)
function playKeySound() {
  const bufferSize = audioContext.sampleRate * 0.03; // 30ms
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const output = buffer.getChannelData(0);
  
  // Génération de bruit blanc filtré pour simuler un clic mécanique
  for (let i = 0; i < bufferSize; i++) {
    output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
  }
  
  const whiteNoise = audioContext.createBufferSource();
  whiteNoise.buffer = buffer;
  
  const filter = audioContext.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 600;
  
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.03);
  
  whiteNoise.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  whiteNoise.start(audioContext.currentTime);
  whiteNoise.stop(audioContext.currentTime + 0.03);
}

// Son de touche Entrée (clic plus profond et long)
function playEnterSound() {
  const bufferSize = audioContext.sampleRate * 0.05; // 50ms
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const output = buffer.getChannelData(0);
  
  // Bruit blanc avec décroissance plus lente
  for (let i = 0; i < bufferSize; i++) {
    output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
  }
  
  const whiteNoise = audioContext.createBufferSource();
  whiteNoise.buffer = buffer;
  
  const filter = audioContext.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 500; // Plus grave que les touches normales
  
  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);
  
  whiteNoise.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  whiteNoise.start(audioContext.currentTime);
  whiteNoise.stop(audioContext.currentTime + 0.05);
}
