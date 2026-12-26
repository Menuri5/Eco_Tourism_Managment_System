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
import { localImages } from '../data/localImages';

const GlobalDataContext = createContext(null);

// ÔöÇÔöÇÔöÇ Helpers: database row -> shape used by the existing pages ÔöÇÔöÇÔöÇ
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
  const imageUrl = d.image_url || '';

  const image = imageUrl ||
    pickPlaceholder(placeholders.destinations, d.id);

  const galleryImages = [
    ...new Set(
      (Array.isArray(d.images) ? d.images : [])
        .filter(url => typeof url === 'string' && url.trim())
        .filter(url => url !== imageUrl)
    ),
  ];

  return {
    id: d.id,
    name: d.name,
    category: d.categories?.name || '',
    categoryId: d.category_id,
    location: d.location,
    district: d.district || '',
    coordinates: {
      lat: num(d.lat),
      lng: num(d.lng),
    },
    rating: num(d.rating),
    reviewCount: num(d.review_count),
    price: num(d.price),

    imageUrl,
    image,
    galleryImages,
    images: [...new Set([image, ...galleryImages])],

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


const mapCampaign = (c) => {
  const mockCampaign = mockCampaigns.find(
    (m) =>
      Number(m.id) === Number(c.id) ||
      (m.slug && m.slug === c.slug)
  );

  const dbGallery = Array.isArray(c.on_the_ground_images)
    ? c.on_the_ground_images
    : [];

  const mockGallery = Array.isArray(mockCampaign?.onTheGroundImages)
    ? mockCampaign.onTheGroundImages
    : [];

  const galleryImages = [
    ...new Set(
      [...dbGallery, ...mockGallery].filter(
        (url) =>
          isHttp(url) &&
          !url.includes('picsum.photos') &&
          !url.includes('bing.com/aclick')
      )
    ),
  ];

  const mainImage =
    mockCampaign?.image ||
    (isHttp(c.image_url) &&
    !c.image_url.includes('bing.com/aclick')
      ? c.image_url
      : pickPlaceholder(placeholders.campaigns, c.id));

  return {
    id: c.id,
    title: c.title,
    slug: c.slug,
    image: mainImage,
    images: galleryImages,
    description: c.description,
    shortDescription: c.short_description || mockCampaign?.shortDescription,
    location: c.location || mockCampaign?.location,
    goal: num(c.goal),
    raised: num(c.raised, mockCampaign?.raised || 0),
    donors: num(c.donors, mockCampaign?.donors || 0),
    daysLeft: c.end_date
      ? daysLeftFrom(c.end_date)
      : mockCampaign?.daysLeft || 0,
    category: c.category || mockCampaign?.category,
    organizer: c.organizer || mockCampaign?.organizer,
    isActive: c.is_active === undefined
      ? !!mockCampaign?.isActive
      : !!c.is_active,
    updates: c.updates || mockCampaign?.updates || [],
    projectLead: c.project_lead || mockCampaign?.projectLead,
    milestones: c.milestones || mockCampaign?.milestones,
    onTheGroundImages: galleryImages,
  };
};

// â”€â”€â”€ Helpers: page shape -> database fields â”€â”€â”€
const normalizeDestinationImage = (value) => {
  const image = String(value ?? '').trim();

  if (!image) return '';

  if (image.startsWith('/images/')) {
    const filename = image.slice('/images/'.length);

    if (localImages.includes(filename)) {
      return image;
    }

    throw new Error(`Invalid local image: ${filename}`);
  }

  if (/^https?:\/\//i.test(image)) {
    try {
      const url = new URL(image);

      if (
        ['http:', 'https:'].includes(url.protocol) &&
        url.hostname
      ) {
        return image;
      }
    } catch {
      // Invalid external URL
    }
  }

  throw new Error(
    'Please select a valid local image or enter a valid HTTP/HTTPS image URL.'
  );
};

const toDbDestination = (x, categories) => {
  const out = {};

  if (x.name !== undefined) out.name = x.name;

  const catId = x.categoryId ??
    (x.category
      ? categories.find(c => c.name === x.category)?.id
      : undefined);

  if (catId !== undefined) out.category_id = catId;

  if (x.location !== undefined) out.location = x.location;
  if (x.district !== undefined) out.district = x.district || null;

  if (x.coordinates) {
    out.lat = x.coordinates.lat;
    out.lng = x.coordinates.lng;
  }

  if (x.price !== undefined) out.price = num(x.price);

  if (x.image !== undefined) {
    out.image_url = normalizeDestinationImage(x.image);
  }

  if (Array.isArray(x.images)) {
    const gallery = x.images
      .map(normalizeDestinationImage)
      .filter(Boolean)
      .filter(image => image !== out.image_url);

    out.images = [...new Set(gallery)];
  }

  if (x.description !== undefined)
    out.description = x.description;

  if (x.highlights !== undefined)
    out.highlights = x.highlights;

  if (x.isFeatured !== undefined)
    out.is_featured = !!x.isFeatured;

  if (x.activities !== undefined)
    out.activities = x.activities;

  if (x.environmentalData !== undefined)
    out.environmental_data = x.environmentalData;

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

const slugify = (s) =>
  String(s || '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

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
    const d = new Date();
    d.setDate(d.getDate() + num(x.daysLeft));
    out.end_date = d.toISOString().slice(0, 10);
  }
  return out;
};

export function GlobalDataProvider({ children }) {
  const [destinations, setDestinations] = useState(mockDestinations);
  const [categories, setCategories] = useState(mockCategories);
  const [guides, setGuides] = useState(mockGuides);
  const [campaigns, setCampaigns] = useState(mockCampaigns);
  const [loading, setLoading] = useState(true);
  const [catalogueReady, setCatalogueReady] = useState(false);

  useEffect(() => {
    try {
      [
        'ecolanka_destinations',
        'ecolanka_categories',
        'ecolanka_guides',
        'ecolanka_campaigns',
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  
  const loadAll = useCallback(async () => {
    setLoading(true);
    setCatalogueReady(false);
    try {
      const [c, d, g, ca] = await Promise.all([
        apiRequest('/categories', { auth: false }),
        apiRequest('/destinations?limit=50&page=1', { auth: false }),
        apiRequest('/guides?limit=50', { auth: false }),
        apiRequest('/campaigns?limit=50', { auth: false }),
      ]);

      // Load all destination pages (API limit is 50 per page).
      const remainingPages = await Promise.all(
        Array.from(
          { length: Math.max(0, (d.totalPages || 1) - 1) },
          (_, index) =>
            apiRequest(`/destinations?limit=50&page=${index + 2}`, {
              auth: false,
            })
        )
      );

      const allDestinations = [
        ...d.data,
        ...remainingPages.flatMap((page) => page.data || []),
      ];

      setCategories(c.data.map(mapCategory));
      setDestinations(allDestinations.map(mapDestination));
      setGuides(g.data.map(mapGuide));
      setCampaigns(ca.data.map(mapCampaign));
      setCatalogueReady(true);
    } catch (e) {
      console.warn(
        'EcoLanka API unavailable, showing built-in demo data:',
        e.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const save = useCallback((promise) => {
    promise.catch((e) => {
      window.alert(`Could not save the change: ${e.message}`);
      loadAll();
    });
    return promise;
  }, [loadAll]);

  // â”€â”€â”€ Destinations CRUD â”€â”€â”€
  const addDestination = useCallback(async (newItem) => {
    if (!catalogueReady) {
      throw new Error('Backend data is not ready. Please reload and try again.');
    }

    const res = await apiRequest('/destinations', {
      method: 'POST',
      body: toDbDestination(newItem, categories),
    });

    const saved = mapDestination({
      ...res.data,
      categories: categories.find(
        c => String(c.id) === String(res.data.category_id)
      ),
    });

    setDestinations(prev => [...prev, saved]);

    return saved;
  }, [categories, catalogueReady]);

  const updateDestination = useCallback(async (id, updates) => {
    if (!catalogueReady) {
      throw new Error('Backend data is not ready. Please reload and try again.');
    }

    if (!destinations.some(d => String(d.id) === String(id))) {
      throw new Error('Destination is not available in the loaded data.');
    }

    const res = await apiRequest(`/destinations/${id}`, {
      method: 'PUT',
      body: toDbDestination(updates, categories),
    });

    const saved = mapDestination({
      ...res.data,
      categories: categories.find(
        c => String(c.id) === String(res.data.category_id)
      ),
    });

    setDestinations(prev =>
      prev.map(d => String(d.id) === String(id) ? saved : d)
    );

    return saved;
  }, [categories, catalogueReady, destinations]);

  const deleteDestination = useCallback(async (id) => {
    if (!catalogueReady) {
      throw new Error('Backend data is not ready. Please reload and try again.');
    }

    if (!destinations.some(d => String(d.id) === String(id))) {
      throw new Error('Destination is not available in the loaded data.');
    }

    await apiRequest(`/destinations/${id}`, {
      method: 'DELETE',
    });

    setDestinations(prev =>
      prev.filter(d => String(d.id) !== String(id))
    );
  }, [catalogueReady, destinations]);



  const getDestination = useCallback(
    (id) => destinations.find((d) => d.id === Number(id)),
    [destinations]
  );

  // â”€â”€â”€ Categories CRUD â”€â”€â”€
  const addCategory = useCallback((newItem) => {
    setCatalogueReady(false);
    const id = Math.max(0, ...categories.map((c) => c.id)) + 1;
    const item = { ...newItem, id, count: 0 };
    setCategories((prev) => [...prev, item]);
    return item;
  }, [categories]);

  const updateCategory = useCallback((id, updates) => {
    setCatalogueReady(false);
    setCategories((prev) =>
      prev.map((c) => c.id === id ? { ...c, ...updates } : c)
    );
  }, []);

  const deleteCategory = useCallback((id) => {
    setCatalogueReady(false);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // â”€â”€â”€ Guides CRUD â”€â”€â”€
  const addGuide = useCallback((newItem) => {
    const tempId = -Date.now();
    const item = { ...newItem, id: tempId, rating: 0, reviewCount: 0 };
    setGuides((prev) => [...prev, item]);

    save(apiRequest('/guides', {
      method: 'POST',
      body: toDbGuide(newItem),
    }))
      .then((res) => {
        const mapped = mapGuide(res.data);
        setGuides((prev) =>
          prev.map((g) => g.id === tempId
            ? { ...item, ...mapped, avatar: item.avatar || mapped.avatar }
            : g)
        );
      })
      .catch(() => {});

    return item;
  }, [save]);

  const updateGuide = useCallback((id, updates) => {
    setGuides((prev) =>
      prev.map((g) => g.id === id ? { ...g, ...updates } : g)
    );
    if (id > 0) {
      save(apiRequest(`/guides/${id}`, {
        method: 'PUT',
        body: toDbGuide(updates),
      })).catch(() => {});
    }
  }, [save]);

  const deleteGuide = useCallback((id) => {
    setGuides((prev) => prev.filter((g) => g.id !== id));
    if (id > 0) {
      save(apiRequest(`/guides/${id}`, { method: 'DELETE' })).catch(() => {});
    }
  }, [save]);

  // â”€â”€â”€ Campaigns CRUD â”€â”€â”€
  const addCampaign = useCallback((newItem) => {
    const tempId = -Date.now();
    const item = { ...newItem, id: tempId, raised: 0, donors: 0, updates: [] };
    setCampaigns((prev) => [...prev, item]);

    save(apiRequest('/campaigns', {
      method: 'POST',
      body: toDbCampaign(newItem),
    }))
      .then((res) => {
        const mapped = mapCampaign(res.data);
        setCampaigns((prev) =>
          prev.map((c) => c.id === tempId
            ? { ...item, ...mapped, image: item.image || mapped.image }
            : c)
        );
      })
      .catch(() => {});

    return item;
  }, [save]);

  const updateCampaign = useCallback((id, updates) => {
    setCampaigns((prev) =>
      prev.map((c) => c.id === id ? { ...c, ...updates } : c)
    );
    if (id > 0) {
      save(apiRequest(`/campaigns/${id}`, {
        method: 'PUT',
        body: toDbCampaign(updates),
      })).catch(() => {});
    }
  }, [save]);

  const deleteCampaign = useCallback((id) => {
    setCampaigns((prev) => prev.filter((c) => c.id !== id));
    if (id > 0) {
      save(apiRequest(`/campaigns/${id}`, { method: 'DELETE' })).catch(() => {});
    }
  }, [save]);

  const getCampaign = useCallback(
    (id) => campaigns.find((c) => c.id === Number(id) || c.slug === id),
    [campaigns]
  );

  const synchronizedCategories = catalogueReady
    ? categories.map(category => ({
      ...category,
      count: destinations.filter(
        destination =>
          String(destination.categoryId) === String(category.id)
      ).length,
    }))
    : categories;

  const value = {
    loading,
    catalogueReady,
    refresh: loadAll,
    destinations,
    addDestination,
    updateDestination,
    deleteDestination,
    getDestination,
    categories: synchronizedCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    guides,
    addGuide,
    updateGuide,
    deleteGuide,
    campaigns,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    getCampaign,
  };

  return (
    <GlobalDataContext.Provider value={value}>
      {children}
    </GlobalDataContext.Provider>
  );
}

// â”€â”€â”€ Hooks â”€â”€â”€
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
    catalogueReady: context.catalogueReady,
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




