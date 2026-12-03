const express = require('express');
const { getRecommendations } = require('../controllers/recommendationController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Recommendations are personal, so a valid session is required.
router.get('/', verifyToken, getRecommendations);

module.exports = router;
