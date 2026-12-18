const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, uploadAvatar } = require('../controllers/profileController');
const { verifyToken } = require('../middleware/authMiddleware');
const { validateProfileUpdate } = require('../middleware/validate');

router.get('/', verifyToken, getProfile);
router.put('/', verifyToken, validateProfileUpdate, updateProfile);
router.post('/avatar', verifyToken, uploadAvatar);

module.exports = router;