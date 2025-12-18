/**
 * @file     terminalController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour les terminaux
 */

/**
 * Rediriger vers le terminal approprié selon le niveau
 */
function redirectToTerminal(req, res) {
  const niveau = req.session.user.niveau || 1;
  
  // Redirection vers le terminal selon le niveau
  switch (niveau) {
    case 1:
      return res.redirect('/terminal/invite');
    case 2:
      return res.redirect('/terminal/operateur');
    case 3:
      return res.redirect('/terminal/contremaitre');
    case 4:
      return res.redirect('/terminal/admin');
    default:
      return res.redirect('/terminal/invite');
  }
}

/**
 * Afficher le terminal INVITÉ (Niveau 1)
 */
function showTerminalInvite(req, res) {
  res.render('pages/terminal', { user: req.session.user });
}

/**
 * Afficher le terminal OPÉRATEUR (Niveau 2+)
 */
function showTerminalOperateur(req, res) {
  res.render('pages/terminal', { user: req.session.user });
}

/**
 * Afficher le terminal CONTREMAÎTRE (Niveau 3+)
 */
function showTerminalContremaitre(req, res) {
  res.render('pages/terminal', { user: req.session.user });
}

/**
 * Afficher le terminal ADMINISTRATEUR (Niveau 4)
 */
function showTerminalAdmin(req, res) {
  res.render('pages/terminal', { user: req.session.user });
}

module.exports = {
  redirectToTerminal,
  showTerminalInvite,
  showTerminalOperateur,
  showTerminalContremaitre,
  showTerminalAdmin
};
