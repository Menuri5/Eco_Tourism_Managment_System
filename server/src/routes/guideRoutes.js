const express = require('express');
const guides = require('../controllers/guideController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public
router.get('/', guides.list);
router.get('/:id', guides.getOne);

// Admin only
router.post('/', verifyToken, checkRole('admin'), guides.create);
router.put('/:id', verifyToken, checkRole('admin'), guides.update);
router.delete('/:id', verifyToken, checkRole('admin'), guides.remove);

module.exports = router;