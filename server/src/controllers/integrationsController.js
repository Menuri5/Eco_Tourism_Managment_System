const supabase = require('../config/supabaseClient');
const {
  getWeatherFor,
  isConfigured: weatherConfigured,
  clearCache,
} = require('../services/weatherService');
const chat = require('../services/chatService');

const saveTestHistory = async (req, provider, result) => {
  try {
    const { data, error } = await supabase
      .from('integration_test_history')
      .insert({
        provider,
        success: result.success,
        configured: result.configured,
        latency_ms: result.latency ?? null,
        message: result.message,
        tested_by: req.user?.id || null,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Integration history save failed:', err.message);
    return null;
  }
};

const getIntegrations = (req, res) => {
  return res.json({
    integrations: [
      {
        id: 'openweather',
        name: 'Weather API',
        provider: 'OpenWeather',
        configured: weatherConfigured(),
      },
      {
        id: 'gemini',
        name: 'AI Chatbot',
        provider: 'Google Gemini',
        configured: chat.isConfigured(),
      },
    ],
  });
};

const getIntegrationHistory = async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10) || 30;
    const limit = Math.min(Math.max(requestedLimit, 1), 100);

    const { data, error } = await supabase
      .from('integration_test_history')
      .select('id, provider, success, configured, latency_ms, message, tested_by, tested_at')
      .order('tested_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Integration history load failed:', error.message);
      return res.status(500).json({
        error: 'Unable to load integration history.',
      });
    }

    return res.json({ history: data || [] });
  } catch (err) {
    console.error('Integration history error:', err.message);
    return res.status(500).json({
      error: 'Unable to load integration history.',
    });
  }
};

const testIntegration = async (req, res) => {
  const { provider } = req.params;
  const startedAt = Date.now();

  if (!['openweather', 'gemini'].includes(provider)) {
    return res.status(404).json({
      error: 'Unknown integration provider.',
    });
  }

  let result;

  try {
    if (provider === 'openweather') {
      if (!weatherConfigured()) {
        result = {
          success: false,
          configured: false,
          latency: null,
          message: 'OpenWeather API key is not configured.',
        };
      } else {
        clearCache();
        await getWeatherFor(6.9271, 79.8612);

        result = {
          success: true,
          configured: true,
          latency: Date.now() - startedAt,
          message: 'OpenWeather connection successful.',
        };
      }
    }

    if (provider === 'gemini') {
      if (!chat.isConfigured()) {
        result = {
          success: false,
          configured: false,
          latency: null,
          message: 'Gemini API key is not configured.',
        };
      } else {
        await chat.reply(
          'Reply with OK.',
          [],
          {},
          { loadCatalogue: async () => 'EcoLanka integration connection test.' },
        );

        result = {
          success: true,
          configured: true,
          latency: Date.now() - startedAt,
          message: 'Gemini connection successful.',
        };
      }
    }
  } catch (err) {
    result = {
      success: false,
      configured: true,
      latency: Date.now() - startedAt,
      message: err.message || 'Connection test failed.',
    };
  }

  const history = await saveTestHistory(req, provider, result);

  return res.json({
    ...result,
    historySaved: Boolean(history),
    history,
  });
};

module.exports = {
  getIntegrations,
  getIntegrationHistory,
  testIntegration,
};
