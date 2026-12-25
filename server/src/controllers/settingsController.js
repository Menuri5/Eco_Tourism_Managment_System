const supabase = require('../config/supabaseClient');

const SETTINGS_FIELDS = [
  'site_name',
  'contact_email',
  'tagline',
  'maintenance_mode',
  'maintenance_message',
  'session_timeout_minutes',
  'api_rate_limit_per_minute',
];

const RESPONSE_FIELDS = [
  'site_name',
  'contact_email',
  'tagline',
  'maintenance_mode',
  'maintenance_message',
  'session_timeout_minutes',
  'api_rate_limit_per_minute',
  'updated_at',
];

const getSettings = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('system_settings')
      .select(RESPONSE_FIELDS.join(','))
      .eq('id', true)
      .single();

    if (error) {
      return res.status(500).json({ error: 'Unable to load system settings' });
    }

    return res.status(200).json({ settings: data });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateSettings = async (req, res) => {
  const body = req.body || {};
  const updates = {};

  for (const field of SETTINGS_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid settings provided' });
  }

  if (
    updates.site_name !== undefined &&
    (typeof updates.site_name !== 'string' || !updates.site_name.trim() || updates.site_name.length > 100)
  ) {
    return res.status(400).json({ error: 'Invalid site name' });
  }

  if (
    updates.contact_email !== undefined &&
    (typeof updates.contact_email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.contact_email))
  ) {
    return res.status(400).json({ error: 'Invalid contact email' });
  }

  if (
    updates.tagline !== undefined &&
    (typeof updates.tagline !== 'string' || updates.tagline.length > 200)
  ) {
    return res.status(400).json({ error: 'Invalid tagline' });
  }

  if (
    updates.maintenance_mode !== undefined &&
    typeof updates.maintenance_mode !== 'boolean'
  ) {
    return res.status(400).json({ error: 'Maintenance mode must be true or false' });
  }

  if (
    updates.maintenance_message !== undefined &&
    (typeof updates.maintenance_message !== 'string' || updates.maintenance_message.length > 1000)
  ) {
    return res.status(400).json({ error: 'Invalid maintenance message' });
  }

  if (
    updates.session_timeout_minutes !== undefined &&
    (!Number.isInteger(updates.session_timeout_minutes) ||
      updates.session_timeout_minutes < 5 ||
      updates.session_timeout_minutes > 1440)
  ) {
    return res.status(400).json({ error: 'Session timeout must be between 5 and 1440 minutes' });
  }

  if (
    updates.api_rate_limit_per_minute !== undefined &&
    (!Number.isInteger(updates.api_rate_limit_per_minute) ||
      updates.api_rate_limit_per_minute < 1 ||
      updates.api_rate_limit_per_minute > 10000)
  ) {
    return res.status(400).json({ error: 'API rate limit must be between 1 and 10000' });
  }

  updates.updated_by = req.user.id;
  updates.updated_at = new Date().toISOString();

  try {
    const { data, error } = await supabase
      .from('system_settings')
      .update(updates)
      .eq('id', true)
      .select(RESPONSE_FIELDS.join(','))
      .single();

    if (error) {
      return res.status(500).json({ error: 'Unable to save system settings' });
    }

    return res.status(200).json({
      message: 'System settings saved successfully',
      settings: data,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getSettings, updateSettings };
