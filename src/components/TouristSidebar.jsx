/**
 * Tourist Sidebar component showing filters and alerts
 */
import React from 'react';
import LiveWeatherAlert from './LiveWeatherAlert';   // fetches real weather for a destination
import { useDestinations, useCategories } from '../context/GlobalDataContext';
import ConservationAlert from './ConservationAlert';  // the one you shared earlier
import { HiFunnel } from 'react-icons/hi2';            // funnel/filter icon
import { useStays } from '../context/StaysContext';

function StaysFilterPanel({ filters }) {
  const { stays } = useStays();

  const propertyTypes = [
    ...new Set(
      stays.map((place) => place.type).filter(Boolean)
    ),
  ].sort();

  const priceOptions = [
    { value: 'any', label: 'Any Price' },
    { value: '$', label: '$ — Budget' },
    { value: '$$', label: '$$ — Moderate' },
    { value: '$$$', label: '$$$ — Premium' },
    { value: '$$$$', label: '$$$$ — Luxury' },
  ];

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <HiFunnel className="text-eco-ocean h-5 w-5" />
        <h3 className="text-lg font-bold text-gray-800">
          Filters
        </h3>
      </div>

      <div className="space-y-5">

        {/* Property and dining types */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Property & Dining Type
          </h4>

          <div className="space-y-2">
            {propertyTypes.map((type) => (
              <label
                key={type}
                className="flex items-center gap-2"
              >
                <input
                  type="checkbox"
                  checked={filters.stayTypes.includes(type)}
                  onChange={() =>
                    filters.setStayTypes((previous) =>
                      previous.includes(type)
                        ? previous.filter((item) => item !== type)
                        : [...previous, type]
                    )
                  }
                  className="h-4 w-4 accent-eco-ocean"
                />

                <span className="text-sm text-gray-600">
                  {type}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Price level */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Price Level
          </h4>

          <div className="space-y-2">
            {priceOptions.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-2"
              >
                <input
                  type="radio"
                  name="stayPriceRange"
                  value={option.value}
                  checked={
                    filters.stayPriceRange === option.value
                  }
                  onChange={(e) =>
                    filters.setStayPriceRange(e.target.value)
                  }
                  className="accent-eco-ocean"
                />

                <span className="text-sm text-gray-600">
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Rating filter */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Minimum Rating
          </h4>

          <select
            aria-label="Minimum stay rating"
            value={filters.stayMinRating}
            onChange={(e) =>
              filters.setStayMinRating(Number(e.target.value))
            }
            className="w-full rounded-lg border border-gray-300 p-2 text-sm"
          >
            <option value={0}>Any Rating</option>
            <option value={4}>4+ Stars</option>
            <option value={4.5}>4.5+ Stars</option>
            <option value={5}>5 Stars</option>
          </select>
        </div>

        {/* Reset filters */}
        <button
          type="button"
          onClick={filters.clearStaysFilters}
          className="w-full border border-eco-ocean text-eco-ocean rounded-lg py-2 text-sm font-medium hover:bg-gray-50"
        >
          Clear Filters
        </button>

      </div>
    </div>
  );
}

export default function TouristSidebar({
  destinationFilters,
  staysFilters,
}) {
  // Show live weather for the first few destinations that have coordinates.
  const { destinations } = useDestinations();
  const { categories } = useCategories();

  const categoryOptions = destinationFilters
    ? (categories || [])
    : ['Wildlife', 'Beaches', 'Mountains', 'Heritage'].map(
      (name) => ({ id: name, name })
    );
  const weatherSpots = (destinations || [])
    .filter((d) => d.id > 0 && (d.coordinates || (d.lat != null && d.lng != null)))
    .slice(0, 2);

  return (
    // sticky top-24 = this sidebar stays visible while scrolling, positioned 24 units from top
    // h-fit = height shrinks to fit its content (doesn't stretch to fill parent)
    <div className="w-72 bg-white rounded-xl shadow-md p-6 h-fit sticky top-24">

      {/* ---- SECTION 1: Filters ---- */}
      {staysFilters ? (
        <StaysFilterPanel filters={staysFilters} />
      ) : (
        <div
          className="mb-8"
          key={destinationFilters ? 'destination-filters' : 'legacy-filters'}
        >
          <div className="flex items-center gap-2 mb-4">
            <HiFunnel className="text-eco-ocean h-5 w-5" />
            <h3 className="text-lg font-bold text-gray-800">
              Filters
            </h3>
          </div>

          <div className="space-y-4">

            {/* Category checkboxes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>

              <div className="space-y-2">
                {categoryOptions.map((cat) => (
                  <label key={cat.id} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={
                        destinationFilters?.categoryIds.includes(
                          String(cat.id)
                        )
                      }
                      onChange={
                        destinationFilters
                          ? () => {
                            const id = String(cat.id);

                            destinationFilters.setCategoryIds(
                              (previous) =>
                                previous.includes(id)
                                  ? previous.filter((item) => item !== id)
                                  : [...previous, id]
                            );
                          }
                          : undefined
                      }
                      className="rounded border-gray-300 text-eco-ocean focus:ring-eco-ocean h-4 w-4"
                    />

                    <span className="ml-2 text-sm text-gray-600">
                      {cat.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price range slider */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Price Range
              </label>

              {destinationFilters && (
                <p className="text-sm font-semibold text-eco-ocean mb-2">
                  Max Price: {
                    destinationFilters.maxPrice === 500
                      ? '$500+'
                      : `$${destinationFilters.maxPrice}`
                  }
                </p>
              )}

              <input
                type="range"
                aria-label="Maximum price"
                min={0}
                max={destinationFilters ? 500 : 100}
                step={1}
                value={destinationFilters?.maxPrice}
                onChange={
                  destinationFilters
                    ? (e) => destinationFilters.setMaxPrice(
                      Number(e.target.value)
                    )
                    : undefined
                }
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-eco-ocean"
              />

              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>{destinationFilters ? '$0' : 'Free'}</span>
                <span>{destinationFilters ? '$500+' : 'Premium'}</span>
              </div>
            </div>

            {/* Rating dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rating
              </label>

              <select
                aria-label="Minimum rating"
                value={destinationFilters?.minRating}
                onChange={
                  destinationFilters
                    ? (e) => destinationFilters.setMinRating(
                      Number(e.target.value)
                    )
                    : undefined
                }
                className="mt-1 block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-eco-ocean focus:outline-none focus:ring-eco-ocean sm:text-sm"
              >
                <option value={0}>Any</option>
                <option value={4}>4+ Stars</option>
                <option value={5}>5 Stars</option>
              </select>
            </div>

          </div>
        </div>
      )}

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