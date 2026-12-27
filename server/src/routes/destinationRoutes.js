const express = require('express');
const destinations = require('../controllers/destinationController');
const { listForDestination, createReview } = require('../controllers/reviewController');
const { getDestinationWeather } = require('../controllers/weatherController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const { validateDestination } = require('../middleware/destinationValidation');

const router = express.Router();

// Public
router.get('/', destinations.list);
router.get('/:id', destinations.getOne);
router.get('/:id/reviews', listForDestination);
router.get('/:id/weather', getDestinationWeather);

// Logged-in users
router.post('/:id/reviews', verifyToken, createReview);

// Admin only
router.post(
    '/',
    verifyToken,
    checkRole('admin'),
    validateDestination,
    destinations.create
);

router.put(
    '/:id',
    verifyToken,
    checkRole('admin'),
    validateDestination,
    destinations.update
);
router.delete('/:id', verifyToken, checkRole('admin'), destinations.remove);

module.exports = router;