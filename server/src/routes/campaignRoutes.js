const express = require('express');
const campaigns = require('../controllers/campaignController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public
router.get('/', campaigns.list);
router.get('/:id', campaigns.getOne);

// Admin only
router.post('/', verifyToken, checkRole('admin'), campaigns.create);
router.put('/:id', verifyToken, checkRole('admin'), campaigns.update);
router.delete('/:id', verifyToken, checkRole('admin'), campaigns.remove);

module.exports = router;