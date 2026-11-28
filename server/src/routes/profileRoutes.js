const express = require('express');
const router = express.Router();
const { getProfile, updateProfile } = require('../controllers/profileController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getProfile);
const { validateProfileUpdate } = require('../middleware/validate');
// ...
router.put('/', verifyToken, validateProfileUpdate, updateProfile);
router.put('/', verifyToken, updateProfile);

module.exports = router;