const express = require('express');
const stays = require('../controllers/stayController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public
router.get('/', stays.list);
router.get('/:id', stays.getOne);

// Admin only
router.post('/', verifyToken, checkRole('admin'), stays.create);
router.put('/:id', verifyToken, checkRole('admin'), stays.update);
router.delete('/:id', verifyToken, checkRole('admin'), stays.remove);

module.exports = router;