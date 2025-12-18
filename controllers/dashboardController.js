/**
 * @file     dashboardController.js
 * @author   Éliott Desbordes-Boom (202257861@edu.clg.qc.ca)
 * @version  1.0
 * @date     29/11/2025
 * @brief    PFI - Panneau RAM - Contrôleur pour le tableau de bord
 */

/**
 * Afficher le tableau de bord principal
 */
function showDashboard(req, res) {
  const user = req.session.user;
  const niveau = user.niveau || 1;
  
  // Définir les permissions selon le niveau
  const permissions = {
    consultation: true,               // Tous niveaux
    commandes: niveau >= 2,           // Opérateur+
    camera: niveau >= 2,              // Opérateur+

    reglages: niveau >= 3,            // Contremaître+
    journal: niveau >= 4,             // Administrateur uniquement
    profils: niveau >= 4              // Administrateur uniquement
  };
  
  res.render('pages/dashboard', {
    user: user,
    permissions: permissions
  });
}

module.exports = {
  showDashboard
};
