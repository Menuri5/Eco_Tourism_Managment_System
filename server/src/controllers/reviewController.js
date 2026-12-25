const supabase = require('../config/supabaseClient');
const { sanitizeText } = require('../utils/sanitize');
const { parsePaging, paged } = require('../utils/crud');

const STATUSES = ['pending', 'approved', 'rejected'];

// Validate the body of a new / edited review
const validateReview = (body) => {
  const rating = Number(body?.rating);
  const title = sanitizeText(body?.title);
  const text = sanitizeText(body?.text, { multiline: true });

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: 'Rating must be a whole number from 1 to 5' };
  }
  if (title.length > 100) return { error: 'Title must be 100 characters or less' };
  if (text.length < 10 || text.length > 2000) {
    return { error: 'Review text must be between 10 and 2000 characters' };
  }
  return { rating, title, text };
};

// Keep the destination's average rating / review count in step with approved reviews
// delta = +1 when a review becomes approved, -1 when an approved review is removed or changed
const adjustStats = async (destinationId, rating, delta) => {
  const { data: d } = await supabase
    .from('destinations').select('rating, review_count').eq('id', destinationId).maybeSingle();
  if (!d) return;
  const count = Number(d.review_count) || 0;
  const newCount = Math.max(0, count + delta);
  const total = Number(d.rating) * count + delta * rating;
  const newRating = newCount === 0 ? 0 : Math.min(5, Math.max(0, Math.round((total / newCount) * 10) / 10));
  await supabase.from('destinations').update({ rating: newRating, review_count: newCount }).eq('id', destinationId);
};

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

    const v = validateReview(req.body);
    if (v.error) return res.status(400).json({ error: v.error });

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
        rating: v.rating,
        title: v.title || null,
        text: v.text,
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

// GET /api/reviews/mine : the logged-in user's own reviews (any status)
const listMine = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*, destinations(id, name)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// PUT /api/reviews/:id : edit own review (goes back to "pending")
const updateMine = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
    const v = validateReview(req.body);
    if (v.error) return res.status(400).json({ error: v.error });

    const { data: existing } = await supabase
      .from('reviews').select('id, status, rating, destination_id')
      .eq('id', Number(id)).eq('user_id', req.user.id).maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Review not found' });

    const { data, error } = await supabase
      .from('reviews')
      .update({ rating: v.rating, title: v.title || null, text: v.text, status: 'pending' })
      .eq('id', Number(id)).eq('user_id', req.user.id)
      .select().maybeSingle();
    if (error) return res.status(400).json({ error: error.message });

    if (existing.status === 'approved') await adjustStats(existing.destination_id, existing.rating, -1);
    return res.json({ message: 'Review updated. It will appear again after moderation.', data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// DELETE /api/reviews/:id : delete own review
const deleteMine = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });

    const { data: existing } = await supabase
      .from('reviews').select('id, status, rating, destination_id')
      .eq('id', Number(id)).eq('user_id', req.user.id).maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Review not found' });

    const { error } = await supabase.from('reviews').delete().eq('id', Number(id)).eq('user_id', req.user.id);
    if (error) return res.status(400).json({ error: error.message });

    if (existing.status === 'approved') await adjustStats(existing.destination_id, existing.rating, -1);
    return res.json({ message: 'Deleted' });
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

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({ error: 'Invalid id' });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status must be pending, approved or rejected' });
    }

    const { data: existing, error: findError } = await supabase
      .from('reviews')
      .select('id, user_id, status, rating, destination_id')
      .eq('id', Number(id))
      .maybeSingle();

    if (findError) return res.status(400).json({ error: findError.message });
    if (!existing) return res.status(404).json({ error: 'Review not found' });

    const { data, error } = await supabase
      .from('reviews')
      .update({ status })
      .eq('id', Number(id))
      .select()
      .maybeSingle();

    if (error) return res.status(400).json({ error: error.message });

    if (existing.status !== 'approved' && status === 'approved') {
      await adjustStats(existing.destination_id, existing.rating, 1);
    }

    if (existing.status === 'approved' && status !== 'approved') {
      await adjustStats(existing.destination_id, existing.rating, -1);
    }

    if (existing.status !== status && existing.user_id) {
      const { error: notificationError } = await supabase
        .from('notifications')
        .insert({
          user_id: existing.user_id,
          type: 'review',
          title: `Review ${status}`,
          message: `Your destination review has been ${status}.`,
          link: '/reviews',
        });

      if (notificationError) {
        console.error('Review notification error:', notificationError);
      }
    }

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

    const { data: existing } = await supabase
      .from('reviews').select('id, status, rating, destination_id').eq('id', Number(id)).maybeSingle();
    if (!existing) return res.status(404).json({ error: 'Review not found' });

    const { error } = await supabase.from('reviews').delete().eq('id', Number(id));
    if (error) return res.status(400).json({ error: error.message });

    if (existing.status === 'approved') await adjustStats(existing.destination_id, existing.rating, -1);
    return res.json({ message: 'Deleted' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  listForDestination, createReview, listMine, updateMine, deleteMine,
  adminList, adminSetStatus, adminDelete,
};
