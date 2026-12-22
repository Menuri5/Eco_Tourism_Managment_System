/**
 * Tourist Sidebar: working filters (Category / Price / Rating) plus weather and conservation alerts.
 * The filters live in the URL (?category=wildlife&maxPrice=40&minRating=4) so the page and the
 * sidebar stay in sync and a filtered view can be shared. Works on /destinations and /stays.
 */
import React from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import LiveWeatherAlert from './LiveWeatherAlert';   // fetches real weather for a destination
import { useDestinations, useCategories } from '../context/GlobalDataContext';
import ConservationAlert from './ConservationAlert';
import { HiFunnel } from 'react-icons/hi2';            // funnel/filter icon

const STAY_TYPES = [
  { value: 'all', label: 'All places' },
  { value: 'stay', label: 'Stays' },
  { value: 'dining', label: 'Dining' },
];
const PRICE_TIERS = [
  { value: '', label: 'Any price' },
  { value: '1', label: '$ (budget)' },
  { value: '2', label: '$$ or less' },
  { value: '3', label: '$$$ or less' },
];

export default function TouristSidebar() {
  const { destinations } = useDestinations();
  const { categories } = useCategories();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const onStays = pathname === '/stays';

  // Show live weather for the first few destinations that have coordinates.
  const weatherSpots = (destinations || [])
    .filter((d) => d.id > 0 && (d.coordinates || (d.lat != null && d.lng != null)))
    .slice(0, 2);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === '' || value === 'all' || value === null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const clearAll = () => {
    const next = new URLSearchParams(params);
    ['category', 'type', 'maxPrice', 'price', 'minRating'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };

  // Price slider goes up to the most expensive destination (rounded up to a multiple of 10)
  const maxPossible = Math.max(10, Math.ceil(Math.max(0, ...(destinations || []).map((d) => Number(d.price) || 0)) / 10) * 10);
  const maxPrice = params.get('maxPrice') ? Number(params.get('maxPrice')) : maxPossible;
  const activeCategory = params.get('category') || 'all';
  const isActiveCategory = (c) => activeCategory === c.slug || activeCategory === String(c.id);
  const hasFilters = ['category', 'type', 'maxPrice', 'price', 'minRating'].some((k) => params.get(k));

  const inputCls = 'mt-1 block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-eco-ocean focus:outline-none focus:ring-eco-ocean sm:text-sm';

  return (
    // sticky top-24 = this sidebar stays visible while scrolling
    <div className="w-72 bg-white rounded-xl shadow-md p-6 h-fit sticky top-24">

      {/* ---- SECTION 1: Filters ---- */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <HiFunnel className="text-eco-ocean h-5 w-5" />
            <h3 className="text-lg font-bold text-gray-800">Filters</h3>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearAll} className="text-xs font-semibold text-eco-ocean hover:underline">
              Clear all
            </button>
          )}
        </div>

        <div className="space-y-5">
          {onStays ? (
            <>
              <fieldset>
                <legend className="block text-sm font-medium text-gray-700 mb-2">Type</legend>
                <div className="space-y-2">
                  {STAY_TYPES.map((t) => (
                    <label key={t.value} className="flex items-center">
                      <input
                        type="radio" name="stay-type"
                        checked={(params.get('type') || 'all') === t.value}
                        onChange={() => setParam('type', t.value)}
                        className="border-gray-300 text-eco-ocean focus:ring-eco-ocean h-4 w-4"
                      />
                      <span className="ml-2 text-sm text-gray-600">{t.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="f-price" className="block text-sm font-medium text-gray-700 mb-1">Price range</label>
                <select id="f-price" className={inputCls} value={params.get('price') || ''} onChange={(e) => setParam('price', e.target.value)}>
                  {PRICE_TIERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
            </>
          ) : (
            <>
              <fieldset>
                <legend className="block text-sm font-medium text-gray-700 mb-2">Category</legend>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input type="radio" name="dest-category" checked={activeCategory === 'all' || !categories.some(isActiveCategory)}
                      onChange={() => setParam('category', 'all')}
                      className="border-gray-300 text-eco-ocean focus:ring-eco-ocean h-4 w-4" />
                    <span className="ml-2 text-sm text-gray-600">All categories</span>
                  </label>
                  {categories.map((c) => (
                    <label key={c.id} className="flex items-center">
                      <input type="radio" name="dest-category" checked={isActiveCategory(c)}
                        onChange={() => setParam('category', c.slug || String(c.id))}
                        className="border-gray-300 text-eco-ocean focus:ring-eco-ocean h-4 w-4" />
                      <span className="ml-2 text-sm text-gray-600">{c.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="f-maxprice" className="block text-sm font-medium text-gray-700 mb-2">
                  Max price: {maxPrice >= maxPossible ? 'Any' : `$${maxPrice}`}
                </label>
                <input
                  id="f-maxprice" type="range" min="0" max={maxPossible} step="5" value={Math.min(maxPrice, maxPossible)}
                  onChange={(e) => setParam('maxPrice', Number(e.target.value) >= maxPossible ? '' : e.target.value)}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-eco-ocean"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Free</span>
                  <span>${maxPossible}+</span>
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="f-rating" className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
            <select id="f-rating" className={inputCls} value={params.get('minRating') || ''} onChange={(e) => setParam('minRating', e.target.value)}>
              <option value="">Any</option>
              <option value="3">3+ stars</option>
              <option value="4">4+ stars</option>
              <option value="4.5">4.5+ stars</option>
            </select>
          </div>
        </div>
      </div>

      {/* ---- SECTION 2: Weather Alerts ---- */}
      <div className="mb-8 border-t pt-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Weather Alerts</h3>
        <div className="space-y-3">
          {/* Live data from GET /api/destinations/:id/weather */}
          {weatherSpots.length === 0 ? (
            <p className="text-xs text-gray-500">No weather data available right now.</p>
          ) : (
            weatherSpots.map((d) => (
              <LiveWeatherAlert key={d.id} destinationId={d.id} fallbackLocation={d.name} />
            ))
          )}
        </div>
      </div>
      
      {/* ---- SECTION 3: Conservation Alerts ---- */}
      <div className="border-t pt-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Conservation Alerts</h3>
        <div className="space-y-3">
          {/* Reuses the ConservationAlert component you shared earlier */}
          <ConservationAlert severity="warning" message="High tide warning at Mirissa beach." />
          <ConservationAlert severity="info" message="Turtle nesting season started." />
        </div>
      </div>
    </div>
  );
}