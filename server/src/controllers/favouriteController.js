const supabase = require('../config/supabaseClient');

// GET /api/favourites : the logged-in user's saved destinations
const listFavourites = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('favourites')
      .select('destination_id, created_at, destinations(*, categories(id, name, slug))')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// POST /api/favourites/:destinationId
const addFavourite = async (req, res) => {
  try {
    const { destinationId } = req.params;
    if (!/^\d+$/.test(destinationId)) return res.status(400).json({ error: 'Invalid destination id' });

    const { data: dest } = await supabase
      .from('destinations').select('id').eq('id', Number(destinationId)).maybeSingle();
    if (!dest) return res.status(404).json({ error: 'Destination not found' });

    const { error } = await supabase
      .from('favourites')
      .upsert([{ user_id: req.user.id, destination_id: Number(destinationId) }], { onConflict: 'user_id,destination_id' });
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ message: 'Added to favourites' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// DELETE /api/favourites/:destinationId
const removeFavourite = async (req, res) => {
  try {
    const { destinationId } = req.params;
    if (!/^\d+$/.test(destinationId)) return res.status(400).json({ error: 'Invalid destination id' });
    const { error } = await supabase
      .from('favourites').delete().eq('user_id', req.user.id).eq('destination_id', Number(destinationId));
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ message: 'Removed from favourites' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { listFavourites, addFavourite, removeFavourite };