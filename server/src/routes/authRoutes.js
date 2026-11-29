const express = require('express');
const router = express.Router();
const {
  register, login, logout, refreshToken, forgotPassword, resetPassword,
} = require('../controllers/authController');
const { verifyToken, checkRole } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  validateRegister, validateLogin, validateEmail, validatePassword,
} = require('../middleware/validate');

router.post('/register', authLimiter, validateRegister, register);
router.post('/login', authLimiter, validateLogin, login);
router.post('/logout', verifyToken, logout);
router.post('/refresh', refreshToken);
router.post('/forgot-password', authLimiter, validateEmail, forgotPassword);
router.post('/reset-password', verifyToken, validatePassword, resetPassword);

router.get('/me', verifyToken, (req, res) => {
  res.json({ user: req.user });
});

router.get('/admin-only', verifyToken, checkRole('admin'), (req, res) => {
  res.json({ message: 'Welcome, admin!' });
});

module.exports = router;