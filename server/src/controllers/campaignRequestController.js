const supabase = require('../config/supabaseClient');
const { sanitizeText } = require('../utils/sanitize');

const STATUSES = ['pending', 'approved', 'rejected'];

const clean = (value, multiline = false) =>
  sanitizeText(value, multiline ? { multiline: true } : {});

const createVolunteerRequest = async (req, res) => {
  try {
    const body = req.body || {};
    const full_name = clean(body.full_name);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message, true);
    const participants = Number(body.participants || 1);
    const campaign_id = body.campaign_id ? Number(body.campaign_id) : null;

    if (full_name.length < 2 || full_name.length > 100)
      return res.status(400).json({ error: 'Enter a valid full name' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: 'Enter a valid email address' });
    if (!Number.isInteger(participants) || participants < 1 || participants > 20)
      return res.status(400).json({ error: 'Participants must be between 1 and 20' });
    if (message.length > 1000 || phone.length > 30)
      return res.status(400).json({ error: 'Message or phone number is too long' });

    if (campaign_id !== null) {
      if (!Number.isInteger(campaign_id))
        return res.status(400).json({ error: 'Invalid campaign id' });
      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns').select('id').eq('id', campaign_id).eq('is_active', true).maybeSingle();
      if (campaignError) return res.status(400).json({ error: campaignError.message });
      if (!campaign) return res.status(404).json({ error: 'Campaign not found or inactive' });
    }

    const { data, error } = await supabase.from('volunteer_requests').insert([{
      user_id: req.user.id, campaign_id, full_name, email,
      phone: phone || null, participants, message: message || null,
    }]).select().single();

    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ message: 'Volunteer request submitted successfully', data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const createDonationRequest = async (req, res) => {
  try {
    const body = req.body || {};
    const full_name = clean(body.full_name);
    const email = clean(body.email).toLowerCase();
    const phone = clean(body.phone);
    const message = clean(body.message, true);
    const amount = Number(body.amount);
    const campaign_id = Number(body.campaign_id);

    if (full_name.length < 2 || full_name.length > 100)
      return res.status(400).json({ error: 'Enter a valid full name' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: 'Enter a valid email address' });
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000)
      return res.status(400).json({ error: 'Enter a valid donation amount' });
    if (!Number.isInteger(campaign_id) || campaign_id <= 0)
      return res.status(400).json({ error: 'Select a valid campaign' });
    if (message.length > 1000 || phone.length > 30)
      return res.status(400).json({ error: 'Message or phone number is too long' });

    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns').select('id').eq('id', campaign_id).eq('is_active', true).maybeSingle();
    if (campaignError) return res.status(400).json({ error: campaignError.message });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found or inactive' });

    const { data, error } = await supabase.from('donation_requests').insert([{
      user_id: req.user.id, campaign_id, full_name, email,
      phone: phone || null, amount, message: message || null,
    }]).select().single();

    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({
      message: 'Donation request submitted. This is not a payment confirmation.',
      data,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const listMine = async (req, res) => {
  try {
    const [volunteers, donations] = await Promise.all([
      supabase.from('volunteer_requests')
        .select('*, campaigns(id, title)').eq('user_id', req.user.id)
        .order('created_at', { ascending: false }),
      supabase.from('donation_requests')
        .select('*, campaigns(id, title)').eq('user_id', req.user.id)
        .order('created_at', { ascending: false }),
    ]);

    if (volunteers.error) return res.status(400).json({ error: volunteers.error.message });
    if (donations.error) return res.status(400).json({ error: donations.error.message });

    return res.json({ volunteer_requests: volunteers.data, donation_requests: donations.data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const adminList = async (req, res) => {
  try {
    const status = req.query.status;
    const type = req.query.type;

    if (status && !STATUSES.includes(status))
      return res.status(400).json({ error: 'Invalid status' });
    if (type && !['volunteer', 'donation'].includes(type))
      return res.status(400).json({ error: 'Invalid request type' });

    const load = async (table) => {
      let query = supabase.from(table)
        .select('*, profiles(name, email), campaigns(id, title)')
        .order('created_at', { ascending: false }).limit(200);
      if (status) query = query.eq('status', status);
      return query;
    };

    const [volunteers, donations] = await Promise.all([
      type === 'donation' ? Promise.resolve({ data: [], error: null }) : load('volunteer_requests'),
      type === 'volunteer' ? Promise.resolve({ data: [], error: null }) : load('donation_requests'),
    ]);

    if (volunteers.error) return res.status(400).json({ error: volunteers.error.message });
    if (donations.error) return res.status(400).json({ error: donations.error.message });

    return res.json({
      volunteer_requests: volunteers.data || [],
      donation_requests: donations.data || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const adminSetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, type } = req.body || {};

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({ error: 'Invalid request id' });
    }

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    if (!['volunteer', 'donation'].includes(type)) {
      return res.status(400).json({ error: 'Invalid request type' });
    }

    const table = type === 'volunteer' ? 'volunteer_requests' : 'donation_requests';

    const { data: existing, error: findError } = await supabase
      .from(table)
      .select('id, user_id, status')
      .eq('id', Number(id))
      .maybeSingle();

    if (findError) return res.status(400).json({ error: findError.message });
    if (!existing) return res.status(404).json({ error: 'Request not found' });

    const { data, error } = await supabase
      .from(table)
      .update({ status })
      .eq('id', Number(id))
      .select()
      .maybeSingle();

    if (error) return res.status(400).json({ error: error.message });

    if (existing.status !== status && existing.user_id) {
      const requestName = type === 'volunteer' ? 'Volunteer' : 'Donation';

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert({
          user_id: existing.user_id,
          type,
          title: `${requestName} request ${status}`,
          message: `Your ${requestName.toLowerCase()} request has been ${status}.`,
          link: '/my-requests',
        });

      if (notificationError) {
        console.error('Campaign request notification error:', notificationError);
      }
    }

    return res.json({ message: 'Request status updated', data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createVolunteerRequest,
  createDonationRequest,
  listMine,
  adminList,
  adminSetStatus,
};

