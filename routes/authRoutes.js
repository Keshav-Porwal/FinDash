const express = require('express');
const { register, login } = require('../controllers/authController');
const { buildRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const loginLimiter = buildRateLimiter({
	windowMs: 15 * 60 * 1000,
	maxRequests: 10,
	message: 'Too many login attempts. Please try again in 15 minutes.',
});

const registerLimiter = buildRateLimiter({
	windowMs: 60 * 60 * 1000,
	maxRequests: 5,
	message: 'Too many registration attempts. Please try again in 1 hour.',
});

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);

module.exports = router;
