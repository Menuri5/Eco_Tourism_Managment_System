const express = require('express');
const { getActivity } = require('../controllers/activityController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', verifyToken, getActivity);

module.exports = router;
