const express = require('express');
const alerts = require('../controllers/conservationAlertController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public route
router.get('/', alerts.listActive);

// Admin-only routes
router.get('/admin', verifyToken, checkRole('admin'), alerts.listAll);
router.post('/', verifyToken, checkRole('admin'), alerts.create);
router.put('/:id', verifyToken, checkRole('admin'), alerts.update);
router.delete('/:id', verifyToken, checkRole('admin'), alerts.remove);

module.exports = router;
