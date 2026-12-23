const express = require('express');
const router = express.Router();
const { getAnalytics, getSystemHealth } = require('../controllers/analyticsController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

router.use(verifyToken);

// Business statistics: admins only
router.get('/', checkRole('admin'), getAnalytics);
// Server health: admins and system managers
router.get('/system', checkRole('admin', 'system_manager'), getSystemHealth);

module.exports = router;