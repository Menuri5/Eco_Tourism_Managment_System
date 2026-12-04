const express = require('express');
const categories = require('../controllers/categoryController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public
router.get('/', categories.listCategories);
router.get('/:id', categories.getOne);

// Admin only
router.post('/', verifyToken, checkRole('admin'), categories.create);
router.put('/:id', verifyToken, checkRole('admin'), categories.update);
router.delete('/:id', verifyToken, checkRole('admin'), categories.remove);

module.exports = router;
