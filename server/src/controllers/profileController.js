const supabase = require('../config/supabaseClient');

// GET /api/profile : à¶­à¶¸à¶±à·Šà¶œà·š profile à¶‘à¶š
const getProfile = async (req, res) => {
  return res.status(200).json({ user: req.user });
};

// PUT /api/profile : à¶­à¶¸à¶±à·Šà¶œà·š profile à¶‘à¶š update à¶šà¶»à¶±à·Šà¶±
const updateProfile = async (req, res) => {
  // à¶¸à·š fields à·€à·’à¶­à¶»à¶ºà·’ à·€à·™à¶±à·ƒà·Š à¶šà¶»à¶±à·Šà¶± à¶´à·”à·…à·”à·€à¶±à·Š (user_type, email, id à·€à·™à¶±à·ƒà·Š à¶šà¶»à¶±à·Šà¶± à¶¶à·‘)
  const allowed = ['name', 'country', 'preferences', 'avatar_url', 'username', 'phone', 'address', 'bio'];  const updates = {};

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      updates[key] = req.body[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  if (updates.name !== undefined && String(updates.name).trim() === '') {
    return res.status(400).json({ error: 'Name cannot be empty' });
  }

  if (updates.preferences !== undefined && !Array.isArray(updates.preferences)) {
    return res.status(400).json({ error: 'Preferences must be an array' });
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({ message: 'Profile updated', user: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// ---- Profile photo -----------------------------------------------------------
// The browser shrinks the photo and sends it as a data URL (see ProfilePage),
// the server checks it and stores it in the public "avatars" Storage bucket.
const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_BYTES = 300 * 1024;
const AVATAR_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// The first bytes of a real image file; stops a script renamed to .jpg
const hasImageSignature = (type, buf) => {
  if (type === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (type === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === 'image/webp') return buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
};

// POST /api/profile/avatar  { image: "data:image/jpeg;base64,..." }
const uploadAvatar = async (req, res) => {
  const image = req.body && req.body.image;
  if (typeof image !== 'string') {
    return res.status(400).json({ error: 'Image is required' });
  }

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match) {
    return res.status(400).json({ error: 'Image must be a JPEG, PNG or WebP file' });
  }

  const type = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_AVATAR_BYTES) {
    return res.status(413).json({ error: 'Image is too large (max 300 KB)' });
  }
  if (!hasImageSignature(type, buffer)) {
    return res.status(400).json({ error: 'File content does not match its type' });
  }

  const ext = AVATAR_TYPES[type];
  const path = `${req.user.id}/avatar.${ext}`;

  try {
    const storage = supabase.storage.from(AVATAR_BUCKET);
    const { error: uploadError } = await storage.upload(path, buffer, {
      contentType: type,
      upsert: true,
      cacheControl: '3600',
    });
    if (uploadError) {
      return res.status(500).json({ error: `Could not upload image: ${uploadError.message}` });
    }

    // ?v= makes the browser fetch the new photo instead of the cached old one
    const url = `${storage.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;

    const { data, error } = await supabase
      .from('profiles')
      .update({ avatar_url: url })
      .eq('id', req.user.id)
      .select()
      .single();
    if (error) {
      return res.status(400).json({ error: error.message });
    }

    // Best effort: remove an older photo saved with a different extension
    const others = Object.values(AVATAR_TYPES).filter((e) => e !== ext).map((e) => `${req.user.id}/avatar.${e}`);
    await storage.remove(others).catch(() => {});

    return res.status(200).json({ message: 'Profile photo updated', user: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { getProfile, updateProfile, uploadAvatar };