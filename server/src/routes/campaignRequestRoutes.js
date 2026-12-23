const express = require('express');
const {
  createVolunteerRequest,
  createDonationRequest,
  listMine,
  adminList,
  adminSetStatus,
} = require('../controllers/campaignRequestController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Logged-in tourists
router.post('/volunteer', verifyToken, checkRole('tourist'), createVolunteerRequest);
router.post('/donation', verifyToken, checkRole('tourist'), createDonationRequest);
router.get('/mine', verifyToken, listMine);

// Admin and System Manager
router.get('/admin', verifyToken, checkRole('admin', 'system_manager'), adminList);
router.patch('/admin/:id/status', verifyToken, checkRole('admin', 'system_manager'), adminSetStatus);

module.exports = router;
