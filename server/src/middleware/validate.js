const { sanitizeText } = require('../utils/sanitize');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Strips HTML tags and control characters (XSS defence in depth)
const clean = (v) => sanitizeText(v);

const passwordError = (password) => {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters';
  if (password.length > 72) return 'Password must be at most 72 characters';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password must contain letters and numbers';
  return null;
};

const validateRegister = (req, res, next) => {
  const { name, email, password, country } = req.body || {};

  if (!name || clean(name).length < 2 || clean(name).length > 100) {
    return res.status(400).json({ error: 'Name must be 2-100 characters' });
  }
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ error: 'A valid email is required' });
  }
  const pwErr = passwordError(password);
  if (pwErr) return res.status(400).json({ error: pwErr });

  req.body.name = clean(name);
  req.body.email = String(email).trim().toLowerCase();
  req.body.country = country ? clean(country).slice(0, 100) : null;
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};
  if (!email || !EMAIL_RE.test(String(email).trim()) || !password) {
    return res.status(400).json({ error: 'Valid email and password are required' });
  }
  req.body.email = String(email).trim().toLowerCase();
  next();
};

const validateEmail = (req, res, next) => {
  const { email } = req.body || {};
  if (!email || !EMAIL_RE.test(String(email).trim())) {
    return res.status(400).json({ error: 'A valid email is required' });
  }
  req.body.email = String(email).trim().toLowerCase();
  next();
};

const validatePassword = (req, res, next) => {
  const pwErr = passwordError((req.body || {}).password);
  if (pwErr) return res.status(400).json({ error: pwErr });
  next();
};

const validateProfileUpdate = (req, res, next) => {
  const body = req.body || {};
  if (body.name !== undefined) body.name = clean(body.name).slice(0, 100);
  if (body.country !== undefined) body.country = clean(body.country).slice(0, 100);
  if (body.avatar_url !== undefined && !/^https?:\/\//.test(String(body.avatar_url))) {
    return res.status(400).json({ error: 'avatar_url must start with http:// or https://' });
  }
  const limits = { username: 50, phone: 30, address: 200, bio: 500 };
  for (const [key, max] of Object.entries(limits)) {
    if (body[key] !== undefined) body[key] = sanitizeText(body[key], { multiline: key === 'bio', max });
  }
  if (Array.isArray(body.preferences)) {
    body.preferences = body.preferences.slice(0, 20).map((p) => clean(p).slice(0, 50));
  }
  req.body = body;
  next();
};

module.exports = {
  validateRegister, validateLogin, validateEmail, validatePassword, validateProfileUpdate,
};