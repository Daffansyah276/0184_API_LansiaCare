const express = require('express');
const router = express.Router();
const akunController = require('../controllers/akunController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

router.use(authenticateToken);
router.use(requireRole('Petugas'));

router.get('/', akunController.getAllAkun);
router.get('/:id', akunController.getAkunById);
router.post('/', akunController.createAkun);
router.put('/:id', akunController.updateAkun);
router.delete('/:id', akunController.deleteAkun);

module.exports = router;
