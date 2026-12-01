const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profileController');
const { verifyToken } = require('../middleware/authMiddleware');
const { validateProfileUpdate } = require('../middleware/validate');

router.get('/', verifyToken, getProfile);
router.put('/', verifyToken, validateProfileUpdate, updateProfile);

module.exports = router;