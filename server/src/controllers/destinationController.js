const { makeResource } = require('../utils/crud');

const destinations = makeResource({
  table: 'destinations',
  // inner join so the category slug can be used as a filter
  select: '*, categories!inner(id, name, slug, icon)',
  fields: [
    'name', 'category_id', 'location', 'lat', 'lng', 'price', 'image_url', 'images',
    'description', 'highlights', 'is_featured', 'activities', 'environmental_data',
  ],
  required: ['name', 'category_id'],
  searchCols: ['name', 'location', 'description'],
  sortable: ['rating', 'price', 'name', 'review_count', 'created_at'],
  defaultSort: { column: 'id', ascending: true },
  extra: (qb, query) => {
    const { category, minPrice, maxPrice, minRating, featured } = query;
    if (category) {
      qb = /^\d+$/.test(category) ? qb.eq('category_id', Number(category)) : qb.eq('categories.slug', category);
    }
    if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) qb = qb.gte('price', Number(minPrice));
    if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) qb = qb.lte('price', Number(maxPrice));
    if (minRating !== undefined && minRating !== '' && !Number.isNaN(Number(minRating))) qb = qb.gte('rating', Number(minRating));
    if (featured === 'true') qb = qb.eq('is_featured', true);
    return qb;
  },
});

module.exports = destinations;