const express = require('express');
const {
  listMine,
  markRead,
  markAllRead,
  deleteMine,
} = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/', listMine);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markRead);
router.delete('/:id', deleteMine);

module.exports = router;
