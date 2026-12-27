const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.get('/profile', authenticateToken, authController.getProfile);
router.put('/profile', authenticateToken, authController.updateProfile);
router.delete('/profile', authenticateToken, authController.deleteProfile);
router.get('/keluarga', authenticateToken, requireRole('Petugas'), authController.getKeluargaAccounts);

module.exports = router;
