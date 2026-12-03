const supabase = require('../config/supabaseClient');
const { parsePaging, paged } = require('../utils/crud');

const STATUSES = ['pending', 'approved', 'rejected'];

// GET /api/destinations/:id/reviews : approved reviews only
const listForDestination = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid destination id' });
    const { page, limit, from, to } = parsePaging(req.query);

    const { data, count, error } = await supabase
      .from('reviews')
      .select('*', { count: 'exact' })
      .eq('destination_id', Number(id))
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .range(from, to);
    if (error) return res.status(400).json({ error: error.message });
    return paged(res, data, count, page, limit);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// POST /api/destinations/:id/reviews : logged-in user, saved as "pending" until a moderator approves
const createReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid destination id' });

    const rating = Number(req.body?.rating);
    const title = String(req.body?.title ?? '').trim();
    const text = String(req.body?.text ?? '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5' });
    }
    if (title.length > 100) return res.status(400).json({ error: 'Title must be 100 characters or less' });
    if (text.length < 10 || text.length > 2000) {
      return res.status(400).json({ error: 'Review text must be between 10 and 2000 characters' });
    }

    const destinationId = Number(id);
    const { data: dest, error: dErr } = await supabase
      .from('destinations').select('id').eq('id', destinationId).maybeSingle();
    if (dErr) return res.status(400).json({ error: dErr.message });
    if (!dest) return res.status(404).json({ error: 'Destination not found' });

    const { data: existing } = await supabase
      .from('reviews').select('id').eq('destination_id', destinationId).eq('user_id', req.user.id).maybeSingle();
    if (existing) return res.status(409).json({ error: 'You have already reviewed this destination' });

    const { data: profile } = await supabase
      .from('profiles').select('name, avatar_url').eq('id', req.user.id).maybeSingle();

    const { data, error } = await supabase
      .from('reviews')
      .insert([{
        destination_id: destinationId,
        user_id: req.user.id,
        user_name: profile?.name || 'Traveller',
        avatar: profile?.avatar_url || null,
        rating,
        title: title || null,
        text,
        status: 'pending',
      }])
      .select()
      .single();
    if (error) return res.status(400).json({ error: error.message });

    return res.status(201).json({
      message: 'Thank you! Your review will appear after moderation.',
      data,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// GET /api/admin/reviews?status=pending : moderation queue
const adminList = async (req, res) => {
  try {
    const { page, limit, from, to } = parsePaging(req.query);
    let qb = supabase
      .from('reviews')
      .select('*, destinations(id, name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);
    if (req.query.status) {
      if (!STATUSES.includes(req.query.status)) return res.status(400).json({ error: 'Invalid status' });
      qb = qb.eq('status', req.query.status);
    }
    const { data, count, error } = await qb;
    if (error) return res.status(400).json({ error: error.message });
    return paged(res, data, count, page, limit);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// PATCH /api/admin/reviews/:id  body: { status: 'approved' | 'rejected' | 'pending' }
const adminSetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Status must be pending, approved or rejected' });

    const { data, error } = await supabase
      .from('reviews').update({ status }).eq('id', Number(id)).select().maybeSingle();
    if (error) return res.status(400).json({ error: error.message });
    if (!data) return res.status(404).json({ error: 'Review not found' });
    return res.json({ data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// DELETE /api/admin/reviews/:id
const adminDelete = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
    const { data, error } = await supabase.from('reviews').delete().eq('id', Number(id)).select('id');
    if (error) return res.status(400).json({ error: error.message });
    if (!data || data.length === 0) return res.status(404).json({ error: 'Review not found' });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { listForDestination, createReview, adminList, adminSetStatus, adminDelete };