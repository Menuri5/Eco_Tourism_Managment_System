const supabase = require('../config/supabaseClient');

// GET /api/categories : all categories with the number of destinations in each
const listCategories = async (req, res) => {
  try {
    const { data: categories, error } = await supabase.from('categories').select('*').order('id');
    if (error) return res.status(400).json({ error: error.message });

    const { data: dests, error: dErr } = await supabase.from('destinations').select('category_id');
    if (dErr) return res.status(400).json({ error: dErr.message });

    const counts = {};
    for (const d of dests) counts[d.category_id] = (counts[d.category_id] || 0) + 1;

    return res.json({ data: categories.map((c) => ({ ...c, count: counts[c.id] || 0 })) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { listCategories };