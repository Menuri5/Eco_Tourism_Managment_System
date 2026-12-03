const supabase = require('../config/supabaseClient');
const { makeResource } = require('../utils/crud');

// Admin CRUD for categories, built on the shared resource helper so that
// create/update/delete behave exactly like destinations, guides and campaigns.
const categories = makeResource({
  table: 'categories',
  fields: ['name', 'slug', 'icon', 'description'],
  required: ['name', 'slug'],
  slugCol: 'slug',
  searchCols: ['name', 'description'],
  sortable: ['name', 'id'],
  defaultSort: { column: 'id', ascending: true },
});

// GET /api/categories : all categories with the number of destinations in each
const listCategories = async (req, res) => {
  try {
    const { data: categoryRows, error } = await supabase.from('categories').select('*').order('id');
    if (error) return res.status(400).json({ error: error.message });

    const { data: dests, error: dErr } = await supabase.from('destinations').select('category_id');
    if (dErr) return res.status(400).json({ error: dErr.message });

    const counts = {};
    for (const d of dests) counts[d.category_id] = (counts[d.category_id] || 0) + 1;

    return res.json({ data: categoryRows.map((c) => ({ ...c, count: counts[c.id] || 0 })) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

// DELETE /api/categories/:id
// destinations.category_id is ON DELETE RESTRICT, so a category still in use
// cannot be removed. Check first and explain, instead of surfacing a raw
// Postgres foreign key error to the client.
const removeCategory = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });

    const { count, error } = await supabase
      .from('destinations')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', Number(id));
    if (error) return res.status(400).json({ error: error.message });

    if (count > 0) {
      return res.status(409).json({
        error: `Cannot delete: ${count} destination(s) still use this category`,
      });
    }

    return categories.remove(req, res);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  listCategories,
  getOne: categories.getOne,
  create: categories.create,
  update: categories.update,
  remove: removeCategory,
};
