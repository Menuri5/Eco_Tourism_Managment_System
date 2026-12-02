const supabase = require('../config/supabaseClient');
const { createAuthClient } = require('../config/supabaseClient');

// Register
const register = async (req, res) => {
  const { name, email, password, country, preferences } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }

  try {
    // 1. Auth user හදනවා (name, country metadata එක්ක, trigger එකට)
    const { data: authData, error: authError } = await createAuthClient().auth.signUp({
      email,
      password,
      options: {
        data: { name, country },
        emailRedirectTo: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email`,
      },
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    // Email already registered: Supabase returns a fake user with no identities
    if (
      !authData?.user ||
      (Array.isArray(authData.user.identities) && authData.user.identities.length === 0)
    ) {
      return res.status(409).json({ error: 'This email is already registered. Please log in.' });
    }

    const userId = authData.user.id;

    // Travel preferences: keep only a short list of short strings
    const cleanPreferences = Array.isArray(preferences)
      ? preferences
          .filter((p) => typeof p === 'string')
          .map((p) => p.trim().slice(0, 50))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    // 2. Profile row එක (trigger එකෙන් හැදිලා ඇත්නම් upsert එකෙන් update වෙනවා)
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert([{ id: userId, name, email, country, user_type: 'tourist', preferences: cleanPreferences }], { onConflict: 'id' });

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    return res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      userId,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Login
const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const { data, error } = await createAuthClient().auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return res.status(401).json({ error: error.message });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }

    return res.status(200).json({
      message: 'Login successful',
      session: data.session,
      user: profile,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Logout
const logout = async (req, res) => {
  const token = req.headers.authorization.split(' ')[1];

  try {
    const { error } = await supabase.auth.admin.signOut(token);

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Refresh: refresh_token එකෙන් අලුත් session එකක්
const refreshToken = async (req, res) => {
  const { refresh_token } = req.body || {};

  if (!refresh_token) {
    return res.status(400).json({ error: 'refresh_token is required' });
  }

  try {
    const { data, error } = await createAuthClient().auth.refreshSession({ refresh_token });

    if (error || !data.session) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    return res.status(200).json({ session: data.session });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Forgot password: reset link එක email එකට යවනවා
const forgotPassword = async (req, res) => {
  const { email } = req.body || {};

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const redirectTo = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password`;

    const { error } = await createAuthClient().auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      console.log('forgotPassword error:', error.message);
    }

    // email එක තියෙනවද නැද්ද හෙළි නොවෙන්න හැමවිටම එකම පිළිතුර
    return res.status(200).json({
      message: 'If this email is registered, a password reset link has been sent.',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// Reset password: (verifyToken ඉස්සරහින් ධාවනය වෙලා req.user ලැබෙනවා)
const resetPassword = async (req, res) => {
  const { password } = req.body || {};

  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  try {
    const { error } = await supabase.auth.admin.updateUserById(req.user.id, { password });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({ message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
// POST /api/auth/change-password : දැන් password එක තහවුරු කරලා අලුත් එකට මාරු කරන්න
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new password are required' });
  }
  if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return res.status(400).json({ error: 'Password must be at least 8 characters with letters and numbers' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'New password must be different from the current one' });
  }

  try {
    const { error: signInError } = await createAuthClient().auth.signInWithPassword({
      email: req.user.email,
      password: currentPassword,
    });
    if (signInError) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const { error } = await supabase.auth.admin.updateUserById(req.user.id, { password: newPassword });
    if (error) return res.status(400).json({ error: error.message });

    return res.status(200).json({ message: 'Password changed successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
module.exports = { register, login, logout, refreshToken, forgotPassword, resetPassword, changePassword };