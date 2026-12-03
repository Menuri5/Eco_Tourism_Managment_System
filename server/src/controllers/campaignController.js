const { makeResource } = require('../utils/crud');

module.exports = makeResource({
  table: 'campaigns',
  fields: [
    'title', 'slug', 'image_url', 'description', 'short_description', 'location', 'goal',
    'raised', 'donors', 'end_date', 'category', 'organizer', 'is_active', 'updates',
    'project_lead', 'milestones', 'on_the_ground_images',
  ],
  required: ['title', 'slug'],
  slugCol: 'slug',
  searchCols: ['title', 'description', 'organizer'],
  filters: { category: 'category', is_active: 'is_active' },
  sortable: ['goal', 'raised', 'donors', 'end_date', 'title'],
  defaultSort: { column: 'id', ascending: true },
});