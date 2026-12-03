const { makeResource } = require('../utils/crud');

module.exports = makeResource({
  table: 'stays',
  fields: [
    'name', 'type', 'category', 'location', 'lat', 'lng', 'rating', 'review_count',
    'price_range', 'image_url', 'images', 'short_description', 'description',
    'amenities', 'contact', 'reviews',
  ],
  required: ['name', 'category'],
  searchCols: ['name', 'location', 'short_description'],
  filters: { category: 'category', type: 'type', price_range: 'price_range' },
  sortable: ['rating', 'name', 'review_count'],
  defaultSort: { column: 'id', ascending: true },
});