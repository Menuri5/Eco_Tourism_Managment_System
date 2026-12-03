const supabase = require('../config/supabaseClient');

const MAX_LIMIT = 50;

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// Remove characters that have a special meaning inside a PostgREST "or" filter
const cleanSearch = (q) => String(q).replace(/[,()%*\\:]/g, ' ').trim().slice(0, 80);

const parsePaging = (query) => {
  const page = toInt(query.page, 1);
  const limit = Math.min(toInt(query.limit, 12), MAX_LIMIT);
  const from = (page - 1) * limit;
  return { page, limit, from, to: from + limit - 1 };
};

// sort=rating (ascending) or sort=-rating (descending); only whitelisted columns
const applySort = (qb, sortParam, allowed, fallback) => {
  let column = fallback.column;
  let ascending = fallback.ascending;
  if (sortParam) {
    const raw = String(sortParam);
    const name = raw.replace(/^-/, '');
    if (allowed.includes(name)) {
      column = name;
      ascending = !raw.startsWith('-');
    }
  }
  return qb.order(column, { ascending });
};

const pick = (body, fields) => {
  const out = {};
  for (const f of fields) {
    if (body && body[f] !== undefined) out[f] = body[f];
  }
  return out;
};

const paged = (res, data, count, page, limit) =>
  res.json({
    data,
    page,
    limit,
    total: count ?? 0,
    totalPages: Math.ceil((count ?? 0) / limit),
  });

/**
 * Builds list / getOne / create / update / remove handlers for a table.
 * config: { table, select, fields, required, searchCols, filters, sortable, defaultSort, slugCol, extra }
 *  - filters: { queryParam: 'column' } (exact match)
 *  - extra(qb, query): add custom filters, must return the query builder (not async)
 */
const makeResource = (config) => {
  const {
    table,
    select = '*',
    fields,
    required = [],
    searchCols = [],
    filters = {},
    sortable = [],
    defaultSort = { column: 'id', ascending: true },
    slugCol = null,
    extra = null,
  } = config;

  const list = async (req, res) => {
    try {
      const { page, limit, from, to } = parsePaging(req.query);
      let qb = supabase.from(table).select(select, { count: 'exact' });

      if (req.query.q && searchCols.length) {
        const s = cleanSearch(req.query.q);
        if (s) qb = qb.or(searchCols.map((c) => `${c}.ilike.%${s}%`).join(','));
      }
      for (const [param, column] of Object.entries(filters)) {
        const v = req.query[param];
        if (v !== undefined && v !== '') qb = qb.eq(column, v);
      }
      if (extra) qb = extra(qb, req.query);

      qb = applySort(qb, req.query.sort, sortable, defaultSort).range(from, to);

      const { data, count, error } = await qb;
      if (error) return res.status(400).json({ error: error.message });
      return paged(res, data, count, page, limit);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const getOne = async (req, res) => {
    try {
      const { id } = req.params;
      let qb = supabase.from(table).select(select);
      if (/^\d+$/.test(id)) qb = qb.eq('id', Number(id));
      else if (slugCol) qb = qb.eq(slugCol, id);
      else return res.status(400).json({ error: 'Invalid id' });

      const { data, error } = await qb.maybeSingle();
      if (error) return res.status(400).json({ error: error.message });
      if (!data) return res.status(404).json({ error: 'Not found' });
      return res.json({ data });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const create = async (req, res) => {
    try {
      const payload = pick(req.body, fields);
      const missing = required.filter((f) => payload[f] === undefined || payload[f] === '');
      if (missing.length) {
        return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
      }
      const { data, error } = await supabase.from(table).insert([payload]).select().single();
      if (error) return res.status(400).json({ error: error.message });
      return res.status(201).json({ data });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const update = async (req, res) => {
    try {
      const { id } = req.params;
      if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
      const payload = pick(req.body, fields);
      if (Object.keys(payload).length === 0) {
        return res.status(400).json({ error: 'No valid fields to update' });
      }
      const { data, error } = await supabase
        .from(table)
        .update(payload)
        .eq('id', Number(id))
        .select()
        .maybeSingle();
      if (error) return res.status(400).json({ error: error.message });
      if (!data) return res.status(404).json({ error: 'Not found' });
      return res.json({ data });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  const remove = async (req, res) => {
    try {
      const { id } = req.params;
      if (!/^\d+$/.test(id)) return res.status(400).json({ error: 'Invalid id' });
      const { data, error } = await supabase.from(table).delete().eq('id', Number(id)).select('id');
      if (error) return res.status(400).json({ error: error.message });
      if (!data || data.length === 0) return res.status(404).json({ error: 'Not found' });
      return res.json({ message: 'Deleted' });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  };

  return { list, getOne, create, update, remove };
};

module.exports = { makeResource, parsePaging, paged, pick, toInt };