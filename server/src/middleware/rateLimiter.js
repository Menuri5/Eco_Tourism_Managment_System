const { rateLimit } = require('express-rate-limit');

const makeLimiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000, // විනාඩි 15
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message },
  });

// සාමාන්‍ය API: විනාඩි 15කට 300
const apiLimiter = makeLimiter(300, 'Too many requests, please try again later');
// login/register/forgot-password (brute-force වළක්වන්න): විනාඩි 15කට 20
const authLimiter = makeLimiter(20, 'Too many attempts, please try again in 15 minutes');
// chat: every message spends LLM provider quota, so this is tighter than the
// general API limit — විනාඩි 15කට 30
const chatLimiter = makeLimiter(30, 'Too many chat messages, please try again in 15 minutes');

module.exports = { apiLimiter, authLimiter, chatLimiter };