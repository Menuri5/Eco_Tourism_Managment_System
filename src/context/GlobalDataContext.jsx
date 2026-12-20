/**
 * GlobalDataContext - Shared state for Destinations, Categories, Guides, and Campaigns.
 * Data is loaded from the EcoLanka API (Supabase). The built-in mock data is only a
 * fallback that is shown while loading, or if the API cannot be reached.
 * Admin changes are applied instantly on screen and saved to the API in the background.
 * (Categories are still local-only until the category admin API is added.)
 */
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest } from '../api/api';
import { placeholders } from '../assets/placeholder';
import { destinations as mockDestinations } from '../data/destinations';
import { categories as mockCategories } from '../data/categories';
import { guides as mockGuides } from '../data/guides';
import { campaigns as mockCampaigns } from '../data/campaigns';

const GlobalDataContext = createContext(null);

// ─── Helpers: database row -> shape used by the existing pages ───
const pickPlaceholder = (list, id) => list[Math.abs(Number(id) - 1) % list.length];
const isHttp = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
const num = (v, fallback = 0) => (v === null || v === undefined || v === '' ? fallback : Number(v));

const mapCategory = (c) => {
  const mock = mockCategories.find((m) => m.id === c.id);
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    icon: c.icon,
    description: c.description,
    count: c.count ?? 0,
    image: mock?.image ?? pickPlaceholder(placeholders.categories, c.id),
  };
};

const mapDestination = (d) => {
  const image = d.image_url || pickPlaceholder(placeholders.destinations, d.id);
  const extra = Array.isArray(d.images) ? d.images : [];
  return {
    id: d.id,
    name: d.name,
    category: d.categories?.name || '',
    categoryId: d.category_id,
    location: d.location,
    coordinates: { lat: num(d.lat), lng: num(d.lng) },
    rating: num(d.rating),
    reviewCount: num(d.review_count),
    price: num(d.price),
    image,
    images: [image, ...extra],
    description: d.description,
    highlights: d.highlights || [],
    isFeatured: !!d.is_featured,
    activities: d.activities || [],
    environmentalData: d.environmental_data || {},
  };
};

const mapGuide = (g) => ({
  id: g.id,
  name: g.name,
  avatar: g.avatar_url || pickPlaceholder(placeholders.avatars, g.id),
  specialization: g.specialization,
  location: g.location,
  rating: num(g.rating),
  reviewCount: num(g.review_count),
  experience: num(g.experience_years),
  languages: g.languages || [],
  bio: g.bio,
  certifications: g.certifications || [],
  pricePerDay: num(g.price_per_day),
});

const daysLeftFrom = (endDate) =>
  endDate ? Math.max(0, Math.ceil((new Date(endDate) - Date.now()) / 86400000)) : 0;

const mapCampaign = (c) => ({
  id: c.id,
  title: c.title,
  slug: c.slug,
  image: c.image_url || pickPlaceholder(placeholders.campaigns, c.id),
  description: c.description,
  shortDescription: c.short_description || undefined,
  location: c.location || undefined,
  goal: num(c.goal),
  raised: num(c.raised),
  donors: num(c.donors),
  daysLeft: daysLeftFrom(c.end_date),
  category: c.category,
  organizer: c.organizer,
  isActive: !!c.is_active,
  updates: c.updates || [],
  projectLead: c.project_lead || undefined,
  milestones: c.milestones || undefined,
  onTheGroundImages: c.on_the_ground_images || undefined,
});

// ─── Helpers: page shape -> database fields (only what was provided) ───
const toDbDestination = (x, categories) => {
  const out = {};
  if (x.name !== undefined) out.name = x.name;
  const catId = x.categoryId ?? (x.category ? categories.find((c) => c.name === x.category)?.id : undefined);
  if (catId !== undefined) out.category_id = catId;
  if (x.location !== undefined) out.location = x.location;
  if (x.coordinates) { out.lat = x.coordinates.lat; out.lng = x.coordinates.lng; }
  if (x.price !== undefined) out.price = num(x.price);
  if (isHttp(x.image) && !placeholders.destinations.includes(x.image)) out.image_url = x.image;
  if (Array.isArray(x.images)) out.images = x.images.filter((u) => isHttp(u) && !placeholders.destinations.includes(u));
  if (x.description !== undefined) out.description = x.description;
  if (x.highlights !== undefined) out.highlights = x.highlights;
  if (x.isFeatured !== undefined) out.is_featured = !!x.isFeatured;
  if (x.activities !== undefined) out.activities = x.activities;
  if (x.environmentalData !== undefined) out.environmental_data = x.environmentalData;
  return out;
};

const toDbGuide = (x) => {
  const out = {};
  if (x.name !== undefined) out.name = x.name;
  if (isHttp(x.avatar) && !placeholders.avatars.includes(x.avatar)) out.avatar_url = x.avatar;
  if (x.specialization !== undefined) out.specialization = x.specialization;
  if (x.location !== undefined) out.location = x.location;
  if (x.experience !== undefined) out.experience_years = num(x.experience);
  if (x.languages !== undefined) out.languages = x.languages;
  if (x.bio !== undefined) out.bio = x.bio;
  if (x.certifications !== undefined) out.certifications = x.certifications;
  if (x.pricePerDay !== undefined) out.price_per_day = num(x.pricePerDay);
  return out;
};

const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const toDbCampaign = (x) => {
  const out = {};
  if (x.title !== undefined) out.title = x.title;
  if (x.slug !== undefined || x.title !== undefined) out.slug = x.slug || slugify(x.title);
  if (isHttp(x.image) && !placeholders.campaigns.includes(x.image)) out.image_url = x.image;
  if (x.description !== undefined) out.description = x.description;
  if (x.shortDescription !== undefined) out.short_description = x.shortDescription;
  if (x.location !== undefined) out.location = x.location;
  if (x.goal !== undefined) out.goal = num(x.goal);
  if (x.category !== undefined) out.category = x.category;
  if (x.organizer !== undefined) out.organizer = x.organizer;
  if (x.isActive !== undefined) out.is_active = !!x.isActive;
  if (x.daysLeft !== undefined) {
    const d = new Date(); d.setDate(d.getDate() + num(x.daysLeft));
    out.end_date = d.toISOString().slice(0, 10);
  }
  return out;
};

// Fetch every page of destinations from the API.
async function fetchAllDestinations() {
  const limit = 50;

  const firstPage = await apiRequest(
    `/destinations?limit=${limit}&page=1`,
    { auth: false }
  );

  const allDestinations = [...firstPage.data];

  for (let page = 2; page <= firstPage.totalPages; page++) {
    const response = await apiRequest(
      `/destinations?limit=${limit}&page=${page}`,
      { auth: false }
    );

    allDestinations.push(...response.data);
  }

  return {
    ...firstPage,
    data: allDestinations,
  };
}

export function GlobalDataProvider({ children }) {
  // ─── State (starts with built-in demo data, replaced by API data) ───
  const [destinations, setDestinations] = useState(mockDestinations);
  const [categories, setCategories] = useState(mockCategories);
  const [guides, setGuides] = useState(mockGuides);
  const [campaigns, setCampaigns] = useState(mockCampaigns);
  const [loading, setLoading] = useState(true);

  // Old versions cached data in localStorage; the API is the source of truth now
  useEffect(() => {
    try {
      ['ecolanka_destinations', 'ecolanka_categories', 'ecolanka_guides', 'ecolanka_campaigns']
        .forEach((k) => localStorage.removeItem(k));
    } catch { /* ignore */ }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [c, d, g, ca] = await Promise.all([
        apiRequest('/categories', { auth: false }),
        fetchAllDestinations(),
        apiRequest('/guides?limit=50', { auth: false }),
        apiRequest('/campaigns?limit=50', { auth: false }),
      ]);
      setCategories(c.data.map(mapCategory));
      setDestinations(d.data.map(mapDestination));
      setGuides(g.data.map(mapGuide));
      setCampaigns(ca.data.map(mapCampaign));
    } catch (e) {
      console.warn('EcoLanka API unavailable, showing built-in demo data:', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Save to the API; on failure tell the user and reload the real data
  const save = useCallback((promise) => {
    promise.catch((e) => {
      window.alert(`Could not save the change: ${e.message}`);
      loadAll();
    });
    return promise;
  }, [loadAll]);

  // ─── Destinations CRUD ───
  const addDestination = useCallback((newItem) => {
    const tempId = -Date.now();
    const item = { ...newItem, id: tempId, rating: 0, reviewCount: 0 };
    setDestinations((prev) => [...prev, item]);
    save(apiRequest('/destinations', { method: 'POST', body: toDbDestination(newItem, categories) }))
      .then((res) => {
        const saved = mapDestination({ ...res.data, categories: categories.find((c) => c.id === res.data.category_id) });
        setDestinations((prev) => prev.map((d) => (d.id === tempId ? { ...item, ...saved, image: item.image || saved.image } : d)));
      })
      .catch(() => { });
    return item;
  }, [categories, save]);

  const updateDestination = useCallback((id, updates) => {
    setDestinations((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
    if (id > 0) save(apiRequest(`/destinations/${id}`, { method: 'PUT', body: toDbDestination(updates, categories) })).catch(() => { });
  }, [categories, save]);

  const deleteDestination = useCallback((id) => {
    setDestinations((prev) => prev.filter((d) => d.id !== id));
    if (id > 0) save(apiRequest(`/destinations/${id}`, { method: 'DELETE' })).catch(() => { });
  }, [save]);

  const getDestination = useCallback((id) => destinations.find((d) => d.id === Number(id)), [destinations]);

  // ─── Categories CRUD (local only for now) ───
  const addCategory = useCallback((newItem) => {
    const id = Math.max(0, ...categories.map((c) => c.id)) + 1;
    const item = { ...newItem, id, count: 0 };
    setCategories((prev) => [...prev, item]);
    return item;
  }, [categories]);

  const updateCategory = useCallback((id, updates) => {
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  }, []);

  const deleteCategory = useCallback((id) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // ─── Guides CRUD ───
  const addGuide = useCallback((newItem) => {
    const tempId = -Date.now();
    const item = { ...newItem, id: tempId, rating: 0, reviewCount: 0 };
    setGuides((prev) => [...prev, item]);
    save(apiRequest('/guides', { method: 'POST', body: toDbGuide(newItem) }))
      .then((res) => setGuides((prev) => prev.map((g) => (g.id === tempId ? { ...item, ...mapGuide(res.data), avatar: item.avatar || mapGuide(res.data).avatar } : g))))
      .catch(() => { });
    return item;
  }, [save]);

  const updateGuide = useCallback((id, updates) => {
    setGuides((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
    if (id > 0) save(apiRequest(`/guides/${id}`, { method: 'PUT', body: toDbGuide(updates) })).catch(() => { });
  }, [save]);

  const deleteGuide = useCallback((id) => {
    setGuides((prev) => prev.filter((g) => g.id !== id));
    if (id > 0) save(apiRequest(`/guides/${id}`, { method: 'DELETE' })).catch(() => { });
  }, [save]);

  // ─── Campaigns CRUD ───
  const addCampaign = useCallback((newItem) => {
    const tempId = -Date.now();
    const item = { ...newItem, id: tempId, raised: 0, donors: 0, updates: [] };
    setCampaigns((prev) => [...prev, item]);
    save(apiRequest('/campaigns', { method: 'POST', body: toDbCampaign(newItem) }))
      .then((res) => setCampaigns((prev) => prev.map((c) => (c.id === tempId ? { ...item, ...mapCampaign(res.data), image: item.image || mapCampaign(res.data).image } : c))))
      .catch(() => { });
    return item;
  }, [save]);

  const updateCampaign = useCallback((id, updates) => {
    setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    if (id > 0) save(apiRequest(`/campaigns/${id}`, { method: 'PUT', body: toDbCampaign(updates) })).catch(() => { });
  }, [save]);

  const deleteCampaign = useCallback((id) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (id > 0) save(apiRequest(`/campaigns/${id}`, { method: 'DELETE' })).catch(() => { });
  }, [save]);

  const getCampaign = useCallback((id) => campaigns.find((c) => c.id === Number(id) || c.slug === id), [campaigns]);

  const value = {
    loading, refresh: loadAll,
    destinations, addDestination, updateDestination, deleteDestination, getDestination,
    categories, addCategory, updateCategory, deleteCategory,
    guides, addGuide, updateGuide, deleteGuide,
    campaigns, addCampaign, updateCampaign, deleteCampaign, getCampaign,
  };

  return (
    <GlobalDataContext.Provider value={value}>
      {children}
    </GlobalDataContext.Provider>
  );
}

// ─── Hooks ───
export function useDestinations() {
  const context = useContext(GlobalDataContext);
  if (!context) throw new Error('useDestinations must be used within GlobalDataProvider');
  return {
    destinations: context.destinations,
    addDestination: context.addDestination,
    updateDestination: context.updateDestination,
    deleteDestination: context.deleteDestination,
    getDestination: context.getDestination,
    loading: context.loading,
    refresh: context.refresh,
  };
}

export function useCategories() {
  const context = useContext(GlobalDataContext);
  if (!context) throw new Error('useCategories must be used within GlobalDataProvider');
  return {
    categories: context.categories,
    addCategory: context.addCategory,
    updateCategory: context.updateCategory,
    deleteCategory: context.deleteCategory,
  };
}

export function useGuides() {
  const context = useContext(GlobalDataContext);
  if (!context) throw new Error('useGuides must be used within GlobalDataProvider');
  return {
    guides: context.guides,
    addGuide: context.addGuide,
    updateGuide: context.updateGuide,
    deleteGuide: context.deleteGuide,
  };
}

export function useCampaigns() {
  const context = useContext(GlobalDataContext);
  if (!context) throw new Error('useCampaigns must be used within GlobalDataProvider');
  return {
    campaigns: context.campaigns,
    addCampaign: context.addCampaign,
    updateCampaign: context.updateCampaign,
    deleteCampaign: context.deleteCampaign,
    getCampaign: context.getCampaign,
  };
}