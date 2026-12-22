const express = require('express');
const router = express.Router();

const {
  getDashboard,
} = require('../controllers/dashboardController');

const {
  verifyToken,
  checkRole,
} = require('../middleware/authMiddleware');

router.use(verifyToken, checkRole('admin'));

router.get('/', getDashboard);

module.exports = router;