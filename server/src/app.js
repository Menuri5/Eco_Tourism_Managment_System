const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const supabase = require('./config/supabaseClient');
const { apiLimiter } = require('./middleware/rateLimiter');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const adminRoutes = require('./routes/adminRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const destinationRoutes = require('./routes/destinationRoutes');
const reviewAdminRoutes = require('./routes/reviewAdminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const favouriteRoutes = require('./routes/favouriteRoutes');
const guideRoutes = require('./routes/guideRoutes');
const campaignRoutes = require('./routes/campaignRoutes');
const campaignRequestRoutes = require('./routes/campaignRequestRoutes');
const conservationAlertRoutes = require('./routes/conservationAlertRoutes');
const stayRoutes = require('./routes/stayRoutes');
const recommendationRoutes = require('./routes/recommendationRoutes');
const chatRoutes = require('./routes/chatRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const activityRoutes = require('./routes/activityRoutes');

const analyticsRoutes = require('./routes/analyticsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const integrationsRoutes = require('./routes/integrationsRoutes');
const requestStats = require('./services/requestStats');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const allowedOrigins = [process.env.FRONTEND_URL].filter(Boolean);
app.use(cors({
  origin: (origin, callback) => {
    const ok = !origin || allowedOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin);
    callback(null, ok);
  },
}));
// A profile photo is a larger JSON body than anything else; this must come first
// so the 100kb parser below does not reject it.
app.use('/api/profile/avatar', express.json({ limit: '450kb' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', apiLimiter);
app.use('/api', requestStats.middleware); // feeds the System Manager dashboard

app.get('/', (req, res) => {
  res.json({ message: 'EcoLanka API is running' });
});

app.get('/api/test-db', async (req, res) => {
  // auth.getSession() only reads local state: it returns no error even when the
  // API key is wrong, so it reported a healthy database while every data route
  // failed. A real read is the only honest check.
  const { error } = await supabase
    .from('categories')
    .select('id', { count: 'exact', head: true });
  if (error) return res.status(500).json({ connected: false, error: error.message });
  res.json({ connected: true, message: 'Supabase connected successfully' });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin/users', adminRoutes);
app.use('/api/admin/analytics', analyticsRoutes);
app.use('/api/admin/settings', settingsRoutes);
app.use('/api/admin/integrations', integrationsRoutes);
app.use('/api/admin/reviews', reviewAdminRoutes);

app.use('/api/reviews', reviewRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/favourites', favouriteRoutes);
app.use('/api/guides', guideRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/campaign-requests', campaignRequestRoutes);
app.use('/api/conservation-alerts', conservationAlertRoutes);
app.use('/api/stays', stayRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/activity', activityRoutes);

// Ã Â¶Â±Ã Â·Å“Ã Â¶Â¯Ã Â¶Â±Ã Â·Å Ã Â¶Â±Ã Â·Â route
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler (Ã Â¶Å¡Ã Â·ÂÃ Â¶Â©Ã Â·â€Ã Â¶Â«Ã Â·â€ JSON body Ã Â·â‚¬Ã Â¶Â½Ã Â¶Â§ stack trace Ã Â·â‚¬Ã Â·â„¢Ã Â¶Â±Ã Â·â€Ã Â·â‚¬Ã Â¶Â§ 400)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  // An oversized body is a client mistake, not a server fault. It was falling
  // through to the 500 branch below, which also logged a full stack trace â€”
  // letting anyone flood the logs by repeatedly posting a large body.
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }

  // body-parser and friends raise http-errors, which carry a 4xx status and
  // expose: true when the message is safe to return to the client.
  const status = err.status || err.statusCode;
  if (status >= 400 && status < 500) {
    return res.status(status).json({ error: err.expose ? err.message : 'Bad request' });
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;




