const supabase = require('../config/supabaseClient');

const ALERT_FIELDS = [
  'title',
  'message',
  'severity',
  'location',
  'destination_id',
  'is_active',
  'starts_at',
  'expires_at',
];

const isValidSeverity = (severity) =>
  ['info', 'warning', 'critical'].includes(severity);

const validateAlert = (data) => {
  if (!data.title || !data.title.trim()) {
    return 'Alert title is required';
  }

  if (!data.message || !data.message.trim()) {
    return 'Alert message is required';
  }

  if (data.severity && !isValidSeverity(data.severity)) {
    return 'Invalid alert severity';
  }

  if (data.starts_at && Number.isNaN(Date.parse(data.starts_at))) {
    return 'Invalid start date';
  }

  if (data.expires_at && Number.isNaN(Date.parse(data.expires_at))) {
    return 'Invalid expiry date';
  }

  if (
    data.starts_at &&
    data.expires_at &&
    Date.parse(data.expires_at) <= Date.parse(data.starts_at)
  ) {
    return 'Expiry date must be after start date';
  }

  return null;
};

// Public: get currently active alerts
exports.listActive = async (req, res) => {
  try {
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('conservation_alerts')
      .select('*')
      .eq('is_active', true)
      .lte('starts_at', now)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ data: data || [] });
  } catch (error) {
    console.error('List active conservation alerts error:', error);
    res.status(500).json({ message: 'Failed to load conservation alerts' });
  }
};

// Admin: get all alerts
exports.listAll = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('conservation_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ data: data || [] });
  } catch (error) {
    console.error('List all conservation alerts error:', error);
    res.status(500).json({ message: 'Failed to load conservation alerts' });
  }
};

// Admin: create alert
exports.create = async (req, res) => {
  try {
    const payload = {};

    ALERT_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    });

    const validationError = validateAlert({
      ...payload,
      severity: payload.severity || 'info',
    });

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    payload.severity = payload.severity || 'info';
    payload.is_active = payload.is_active !== false;
    payload.created_by = req.user.id;

    const { data, error } = await supabase
      .from('conservation_alerts')
      .insert(payload)
      .select()
      .single();

    if (error) throw error;

    // Notify all tourists when an alert is published immediately.
    const startsNow = !payload.starts_at ||
      Date.parse(payload.starts_at) <= Date.now();

    if (data.is_active && startsNow) {
      const { data: tourists, error: touristsError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_type', 'tourist')
        .eq('is_active', true);

      if (touristsError) {
        console.error('Load tourists for alert notification error:', touristsError);
      } else if (tourists && tourists.length > 0) {
        const notifications = tourists.map((tourist) => ({
          user_id: tourist.id,
          type: 'conservation',
          title: data.title,
          message: data.message,
          link: '/notifications',
        }));

        const { error: notificationError } = await supabase
          .from('notifications')
          .insert(notifications);

        if (notificationError) {
          console.error('Conservation notification error:', notificationError);
        }
      }
    }

    res.status(201).json({ message: 'Alert created successfully', data });
  } catch (error) {
    console.error('Create conservation alert error:', error);
    res.status(500).json({ message: 'Failed to create conservation alert' });
  }
};

// Admin: update alert
exports.update = async (req, res) => {
  try {
    const { data: existing, error: fetchError } = await supabase
      .from('conservation_alerts')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (fetchError) throw fetchError;

    if (!existing) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    const payload = {};

    ALERT_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    });

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ message: 'No fields provided to update' });
    }

    const validationError = validateAlert({
      ...existing,
      ...payload,
    });

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    payload.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('conservation_alerts')
      .update(payload)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    const now = Date.now();

    const wasVisible =
      existing.is_active &&
      (!existing.starts_at || Date.parse(existing.starts_at) <= now) &&
      (!existing.expires_at || Date.parse(existing.expires_at) > now);

    const isVisibleNow =
      data.is_active &&
      (!data.starts_at || Date.parse(data.starts_at) <= now) &&
      (!data.expires_at || Date.parse(data.expires_at) > now);

    if (!wasVisible && isVisibleNow) {
      const { data: tourists, error: touristsError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_type', 'tourist')
        .eq('is_active', true);

      if (touristsError) {
        console.error('Load tourists for alert notification error:', touristsError);
      } else if (tourists && tourists.length > 0) {
        const notifications = tourists.map((tourist) => ({
          user_id: tourist.id,
          type: 'conservation',
          title: data.title,
          message: data.message,
          link: '/notifications',
        }));

        const { error: notificationError } = await supabase
          .from('notifications')
          .insert(notifications);

        if (notificationError) {
          console.error('Conservation notification error:', notificationError);
        }
      }
    }

    res.json({ message: 'Alert updated successfully', data });
  } catch (error) {
    console.error('Update conservation alert error:', error);
    res.status(500).json({ message: 'Failed to update conservation alert' });
  }
};

// Admin: delete alert
exports.remove = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('conservation_alerts')
      .delete()
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ message: 'Alert not found' });
    }

    res.json({ message: 'Alert deleted successfully' });
  } catch (error) {
    console.error('Delete conservation alert error:', error);
    res.status(500).json({ message: 'Failed to delete conservation alert' });
  }
};




