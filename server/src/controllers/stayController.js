const { makeResource } = require('../utils/crud');

module.exports = makeResource({
  table: 'stays',
  fields: [
    'name', 'type', 'category', 'location', 'district', 'lat', 'lng', 'rating', 'review_count',
    'price_range', 'image_url', 'images', 'short_description', 'description',
    'amenities', 'contact', 'reviews',
  ],
  required: ['name', 'category'],
  searchCols: ['name', 'location', 'short_description'],
  filters: { category: 'category', type: 'type', price_range: 'price_range', district: 'district' },
  sortable: ['rating', 'name', 'review_count'],
  defaultSort: { column: 'id', ascending: true },
});
