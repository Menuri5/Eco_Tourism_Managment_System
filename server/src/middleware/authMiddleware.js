const supabase = require('../config/supabaseClient');

// à¶†à¶»à¶šà·Šà·‚à¶šà¶ºà· 1: token à¶‘à¶š à·„à¶»à·’à¶¯ à¶¶à¶½à¶±à·€à·
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // "Bearer " à¶šà·œà¶§à·ƒ à¶šà¶´à¶½à·, à¶…à¶šà·”à¶»à·” à¶…à¶­à¶»à·š à¶‡à¶­à·’ à¶…à¶¸à¶­à¶» spaces/quotes à¶‰à·€à¶­à·Š à¶šà¶»à¶±à·€à·
  const token = authHeader.slice(7).trim().replace(/^"|"$/g, '');


  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(401).json({ error: 'User profile not found' });
    }

    req.user = profile;
        if (profile.is_active === false) {
      return res.status(403).json({ error: 'Account suspended' });
    }
    next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// à¶†à¶»à¶šà·Šà·‚à¶šà¶ºà· 2: role à¶‘à¶š à¶¶à¶½à¶±à·€à·
const checkRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.user_type)) {
    return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
  }
  next();
};

/**
 * Optional authentication:
 * Guests can continue using public chat.
 * Logged-in users are identified for conversation persistence.
 */
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim().replace(/^"|"$/g, '');

  if (!token) return next();

  try {
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(401).json({ error: 'User profile not found' });
    }

    if (profile.is_active === false) {
      return res.status(403).json({ error: 'Account suspended' });
    }

    req.user = profile;
    next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { verifyToken, checkRole, optionalAuth };

