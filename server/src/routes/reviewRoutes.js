const express = require('express');
const { listMine, updateMine, deleteMine } = require('../controllers/reviewController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken);

router.get('/mine', listMine);
router.put('/:id', updateMine);
router.delete('/:id', deleteMine);

module.exports = router;