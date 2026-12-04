const supabase = require('../config/supabaseClient');
const { getWeatherFor, isConfigured } = require('../services/weatherService');

/**
 * GET /api/destinations/:id/weather
 * Current conditions for a destination, using the lat/lng already stored on
 * the row. Public: the destination pages are public too.
 */
const getDestinationWeather = async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });

    const { data: destination, error } = await supabase
      .from('destinations')
      .select('id, name, location, lat, lng')
      .eq('id', Number(id))
      .maybeSingle();

    if (error) return res.status(400).json({ error: error.message });
    if (!destination) return res.status(404).json({ error: 'Destination not found' });

    if (destination.lat == null || destination.lng == null) {
      return res.status(422).json({
        error: 'This destination has no coordinates, so weather cannot be shown',
      });
    }

    const weather = await getWeatherFor(destination.lat, destination.lng);

    return res.json({
      data: {
        destinationId: destination.id,
        location: destination.name,
        ...weather,
      },
    });
  } catch (err) {
    // The service sets .status for provider problems; anything else is a bug.
    const status = err.status || 500;
    return res.status(status).json({
      error: err.message,
      // Lets the UI hide the weather panel instead of showing an error to a
      // tourist when the feature simply has not been configured yet.
      configured: isConfigured(),
    });
  }
};

module.exports = { getDestinationWeather };
