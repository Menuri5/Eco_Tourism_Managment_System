/**
 * StaysContext - Shared state for Stays & Dining places.
 * Data is loaded from the EcoLanka API (Supabase `stays` table). The built-in demo data is
 * only a fallback shown while loading, or if the API cannot be reached.
 * Admin changes appear instantly on screen and are saved to the API in the background.
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiRequest } from '../api/api';
import { placeholders } from '../assets/placeholder';
import { stays as mockStays } from '../data/stays';

const StaysContext = createContext(null);

const isHttp = (u) => typeof u === 'string' && /^https?:\/\//.test(u);
const isValidImage = (u) => isHttp(u) || (typeof u === 'string' && u.startsWith('/images/'));
const num = (v, fallback = 0) => (v === null || v === undefined || v === '' ? fallback : Number(v));
const fallbackImage = (id) => placeholders.destinations[Math.abs(Number(id) - 1) % placeholders.destinations.length];

// database row -> shape used by the pages
const mapStay = (s) => {
  const image = s.image_url || fallbackImage(s.id);
  const extra = Array.isArray(s.images) ? s.images.filter(isValidImage) : [];
  return {
    id: s.id,
    name: s.name,
    type: s.type || '',
    category: s.category,
    location: s.location || '',
    district: s.district || '',
    coordinates: { lat: num(s.lat, 7.8731), lng: num(s.lng, 80.7718) },
    rating: num(s.rating),
    reviewCount: num(s.review_count),
    priceRange: s.price_range || '',
    image,
    images: extra.length ? extra : [image],
    shortDescription: s.short_description || '',
    description: s.description || '',
    amenities: Array.isArray(s.amenities) ? s.amenities : [],
    contact: s.contact && typeof s.contact === 'object' ? s.contact : {},
    reviews: Array.isArray(s.reviews) ? s.reviews : [],
  };
};

// page shape -> database fields (only what was provided)
const toDbStay = (x) => {
  const out = {};
  if (x.name !== undefined) out.name = x.name;
  if (x.type !== undefined) out.type = x.type;
  if (x.category !== undefined) out.category = x.category;
  if (x.location !== undefined) out.location = x.location;
  if (x.district !== undefined) out.district = x.district || null;
  if (x.coordinates) { out.lat = x.coordinates.lat; out.lng = x.coordinates.lng; }
  if (x.priceRange !== undefined) out.price_range = x.priceRange;
  if (isValidImage(x.image) && !placeholders.destinations.includes(x.image)) out.image_url = x.image;
  if (Array.isArray(x.images)) out.images = x.images.filter((u) => isValidImage(u) && !placeholders.destinations.includes(u));
  if (x.shortDescription !== undefined) out.short_description = x.shortDescription;
  if (x.description !== undefined) out.description = x.description;
  if (x.amenities !== undefined) out.amenities = x.amenities;
  if (x.contact !== undefined) out.contact = x.contact;
  return out;
};

export function StaysProvider({ children }) {
  const [stays, setStays] = useState(mockStays);
  const [loading, setLoading] = useState(true);

  // Old versions kept the list in localStorage; the API is the source of truth now
  useEffect(() => {
    try { localStorage.removeItem('ecolanka_stays'); } catch { /* ignore */ }
  }, []);

  const loadStays = useCallback(async () => {
    try {
      const res = await apiRequest('/stays?limit=50', { auth: false });
      setStays(res.data.map(mapStay));
    } catch (e) {
      console.warn('EcoLanka API unavailable, showing built-in demo stays:', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadStays(); }, [loadStays]);

  const save = useCallback((promise) => {
    promise.catch((e) => {
      window.alert(`Could not save the change: ${e.message}`);
      loadStays();
    });
    return promise;
  }, [loadStays]);

  /** Add a new stay/dining place */
  const addStay = useCallback((newStay) => {
    const tempId = -Date.now();
    const stay = {
      ...newStay,
      id: tempId,
      rating: 0,
      reviewCount: 0,
      reviews: [],
      images: newStay.images || [newStay.image],
    };
    setStays((prev) => [...prev, stay]);
    save(apiRequest('/stays', { method: 'POST', body: toDbStay(newStay) }))
      .then((res) => {
        const saved = mapStay(res.data);
        setStays((prev) => prev.map((s) => (s.id === tempId ? { ...stay, ...saved, image: stay.image || saved.image } : s)));
      })
      .catch(() => {});
    return stay;
  }, [save]);

  /** Update an existing place by id */
  const updateStay = useCallback((id, updates) => {
    setStays((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    if (id > 0) save(apiRequest(`/stays/${id}`, { method: 'PUT', body: toDbStay(updates) })).catch(() => {});
  }, [save]);

  /** Delete a place by id */
  const deleteStay = useCallback((id) => {
    setStays((prev) => prev.filter((s) => s.id !== id));
    if (id > 0) save(apiRequest(`/stays/${id}`, { method: 'DELETE' })).catch(() => {});
  }, [save]);

  /** Get a single place by id */
  const getStay = useCallback((id) => stays.find((s) => s.id === Number(id)), [stays]);

  return (
    <StaysContext.Provider value={{ stays, loading, addStay, updateStay, deleteStay, getStay }}>
      {children}
    </StaysContext.Provider>
  );
}

export function useStays() {
  const context = useContext(StaysContext);
  if (!context) {
    throw new Error('useStays must be used within a StaysProvider');
  }
  return context;
}

export default StaysContext;


