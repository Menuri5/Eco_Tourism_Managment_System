const express = require('express');
const router = express.Router();

const {
  getIntegrations,
  getIntegrationHistory,
  testIntegration,
} = require('../controllers/integrationsController');

const {
  verifyToken,
  checkRole,
} = require('../middleware/authMiddleware');

router.use(verifyToken, checkRole('admin', 'system_manager'));

router.get('/', getIntegrations);
router.get('/history', getIntegrationHistory);
router.post('/:provider/test', testIntegration);

module.exports = router;
