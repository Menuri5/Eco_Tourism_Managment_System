const supabase = require('../config/supabaseClient');
const { toInt } = require('../utils/crud');

// Scoring weights. Kept here so the ranking is easy to tune and to explain
// in the report.
const W = {
  FAVOURITE_CATEGORY: 3, // same category as something the user already saved
  PREFERRED_CATEGORY: 2, // category matches a slug in profiles.preferences
  FEATURED: 1,           // editorially featured destination
  RATING: 0.4,           // multiplied by the 0-5 rating
};

const MAX_LIMIT = 24;

/**
 * GET /api/recommendations
 * Ranks destinations for the signed-in user from their saved favourites and
 * their stated preferences. Deliberately rule-based rather than model-backed:
 * it needs no external API key, runs in a single pass, and every score can be
 * explained to the user (the `reasons` array).
 */
const getRecommendations = async (req, res) => {
  try {
    const limit = Math.min(toInt(req.query.limit, 6), MAX_LIMIT);

    // What the user already saved: used both to infer taste and to exclude
    // destinations they have clearly already found.
    const { data: favourites, error: favErr } = await supabase
      .from('favourites')
      .select('destination_id, destinations(category_id)')
      .eq('user_id', req.user.id);
    if (favErr) return res.status(400).json({ error: favErr.message });

    const savedIds = new Set((favourites || []).map((f) => f.destination_id));
    const favouriteCategories = new Set(
      (favourites || []).map((f) => f.destinations?.category_id).filter((c) => c != null),
    );

    // profiles.preferences holds category slugs chosen at sign-up.
   const preferences = Array.isArray(req.user.preferences) ? req.user.preferences : [];
const preferredValues = new Set(
  preferences.map((p) => String(p).trim().toLowerCase())
);
    const { data: destinations, error: destErr } = await supabase
      .from('destinations')
      .select('*, categories(id, name, slug, icon)');
    if (destErr) return res.status(400).json({ error: destErr.message });

    const scored = (destinations || [])
      .filter((d) => !savedIds.has(d.id))
      .map((d) => {
        let score = 0;
        const reasons = [];

        // Match categories of destinations the user has favourited.
        if (favouriteCategories.has(d.category_id)) {
          score += W.FAVOURITE_CATEGORY;
          reasons.push(`Similar to destinations you saved in ${d.categories?.name || 'this category'}`);
        }

        // Match categories selected in the user's profile preferences.
        if (
          preferredValues.has(String(d.categories?.slug || '').toLowerCase()) ||
          preferredValues.has(String(d.categories?.name || '').toLowerCase())
        ) {
          score += W.PREFERRED_CATEGORY;
          reasons.push(`Matches your interest in ${d.categories?.name || 'this category'}`);
        }
        if (d.is_featured) {
          score += W.FEATURED;
          reasons.push('Featured destination');
        }
        score += Number(d.rating || 0) * W.RATING;

        return { ...d, score: Math.round(score * 100) / 100, reasons };
      })
      // Highest score first; ties broken by rating so the order is stable.
      .sort((a, b) => b.score - a.score || Number(b.rating || 0) - Number(a.rating || 0))
      .slice(0, limit);

    return res.json({
      data: scored,
      // A brand new user has no favourites and no preferences, so the ranking
      // falls back to featured-then-rating. Say so rather than implying
      // personalisation that did not happen.
personalised: favouriteCategories.size > 0 || preferredValues.size > 0,      basedOn: {
        favourites: savedIds.size,
        preferences: preferences.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { getRecommendations };

