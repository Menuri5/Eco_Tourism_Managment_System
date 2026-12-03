const express = require('express');
const { adminList, adminSetStatus, adminDelete } = require('../controllers/reviewController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken, checkRole('admin'));

router.get('/', adminList);
router.patch('/:id', adminSetStatus);
router.delete('/:id', adminDelete);

module.exports = router;