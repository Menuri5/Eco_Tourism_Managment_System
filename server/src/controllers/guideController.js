const { makeResource } = require('../utils/crud');

module.exports = makeResource({
  table: 'guides',
  fields: [
    'name', 'avatar_url', 'specialization', 'location', 'rating', 'review_count',
    'experience_years', 'languages', 'bio', 'certifications', 'price_per_day',
  ],
  required: ['name'],
  searchCols: ['name', 'specialization', 'location', 'bio'],
  sortable: ['rating', 'price_per_day', 'experience_years', 'name'],
  defaultSort: { column: 'rating', ascending: false },
  // ?language=Tamil
  extra: (qb, query) => (query.language ? qb.contains('languages', [String(query.language)]) : qb),
});