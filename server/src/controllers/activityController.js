const supabase = require('../config/supabaseClient');

const getActivity = async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      reviews,
      favourites,
      volunteers,
      donations,
      conversations,
    ] = await Promise.all([
      supabase
        .from('reviews')
        .select('id, destination_id, rating, title, status, created_at, destinations(id, name)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),

      supabase
        .from('favourites')
        .select('destination_id, created_at, destinations(id, name)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),

      supabase
        .from('volunteer_requests')
        .select('id, campaign_id, participants, status, created_at, campaigns(id, title)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),

      supabase
        .from('donation_requests')
        .select('id, campaign_id, amount, status, created_at, campaigns(id, title)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),

      supabase
        .from('chat_conversations')
        .select('id, title, created_at, updated_at')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(100),
    ]);

    const results = [
      reviews, favourites, volunteers, donations, conversations,
    ];

    const failed = results.find((result) => result.error);
    if (failed) {
      return res.status(400).json({ error: failed.error.message });
    }

    const events = [
      ...(reviews.data || []).map((item) => ({
        id: `review-${item.id}`,
        type: 'review',
        title: 'Submitted a review',
        description: `${item.destinations?.name || 'Destination'} · ${item.rating}/5 stars`,
        status: item.status,
        created_at: item.created_at,
        link: '/reviews',
      })),

      ...(favourites.data || []).map((item) => ({
        id: `favourite-${item.destination_id}`,
        type: 'favourite',
        title: 'Added to favourites',
        description: item.destinations?.name || 'Destination',
        created_at: item.created_at,
        link: '/favourites',
      })),

      ...(volunteers.data || []).map((item) => ({
        id: `volunteer-${item.id}`,
        type: 'volunteer',
        title: 'Volunteer request submitted',
        description: `${item.campaigns?.title || 'Campaign'} · ${item.participants} participant(s)`,
        status: item.status,
        created_at: item.created_at,
        link: '/my-requests',
      })),

      ...(donations.data || []).map((item) => ({
        id: `donation-${item.id}`,
        type: 'donation',
        title: 'Donation request submitted',
        description: `${item.campaigns?.title || 'Campaign'} · Rs. ${Number(item.amount).toLocaleString('en-LK')}`,
        status: item.status,
        created_at: item.created_at,
        link: '/my-requests',
      })),

      ...(conversations.data || []).map((item) => ({
        id: `chat-${item.id}`,
        type: 'chat',
        title: 'AI chat conversation',
        description: item.title || 'New Conversation',
        created_at: item.updated_at || item.created_at,
        link: '/chat-history',
      })),
    ];

    events.sort((a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    return res.json({ data: events });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { getActivity };
