const express = require('express');
const router = express.Router();

const { getSettings, updateSettings } = require('../controllers/settingsController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

router.use(verifyToken, checkRole('admin', 'system_manager'));

router.get('/', getSettings);
router.patch('/', updateSettings);

module.exports = router;
