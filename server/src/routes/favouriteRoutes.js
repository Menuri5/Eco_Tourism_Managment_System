const express = require('express');
const { listFavourites, addFavourite, removeFavourite } = require('../controllers/favouriteController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(verifyToken);

router.get('/', listFavourites);
router.post('/:destinationId', addFavourite);
router.delete('/:destinationId', removeFavourite);

module.exports = router;