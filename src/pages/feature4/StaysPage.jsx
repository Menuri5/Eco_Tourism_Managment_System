
/**
 * StaysPage — Main listing page for Stays & Dining.
 * Includes URL-based category, price and rating filters.
 */

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStays } from '../../context/StaysContext';
import StayCard from '../../components/StayCard';
import SearchBar from '../../components/SearchBar';
import districts from '../../data/districts';

export default function StaysPage() {
  const { stays } = useStays();

  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');

  // Read sidebar filters from URL.
  const typeParam = searchParams.get('type') || 'all';
  const priceParam = Number(searchParams.get('price')) || 0;
  const minRating = Number(searchParams.get('minRating')) || 0;
  const districtParam = searchParams.get('district') || 'all';

  // Update category filter in URL.
  const setActiveFilter = (value) => {
    const next = new URLSearchParams(searchParams);

    if (value === 'all') {
      next.delete('type');
    } else {
      next.set('type', value);
    }

    setSearchParams(next, { replace: true });
  };

  // Update district filter in URL.
  const setDistrictFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete('district');
    else next.set('district', value);
    setSearchParams(next, { replace: true });
  };

  // Filter places.
  const filteredPlaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return (stays || []).filter((place) => {
      // Category filter.
      const matchesCategory =
        typeParam === 'all' ||
        place.category === typeParam;

      // District filter.
      const matchesDistrict =
        districtParam === 'all' || place.district === districtParam;

      // Price filter: $ = 1, $$ = 2, $$$ = 3, $$$$ = 4.
      const priceTier = (place.priceRange || '').trim().length;

      const matchesPrice =
        priceParam === 0 ||
        (priceTier > 0 && priceTier <= priceParam);

      // Minimum rating filter.
      const matchesRating =
        minRating === 0 ||
        Number(place.rating || 0) >= minRating;

      // Search filter.
      const matchesSearch =
        !query ||
        (place.name || '').toLowerCase().includes(query) ||
        (place.location || '').toLowerCase().includes(query) ||
        (place.type || '').toLowerCase().includes(query);

      return (
        matchesCategory &&
        matchesDistrict &&
        matchesPrice &&
        matchesRating &&
        matchesSearch
      );
    });
  }, [stays, typeParam, priceParam, minRating, districtParam, searchQuery]);

  // Filter tabs.
  const filterTabs = [
    {
      key: 'all',
      label: 'All Places',
      count: stays.length,
    },
    {
      key: 'stay',
      label: 'Stays & Hotels',
      count: stays.filter(
        (s) => s.category === 'stay'
      ).length,
    },
    {
      key: 'dining',
      label: 'Dining & Restaurants',
      count: stays.filter(
        (s) => s.category === 'dining'
      ).length,
    },
  ];

  return (
    <div className="animate-fade-in">

      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Stays & Dining
        </h1>

        <p className="text-gray-600">
          Discover sustainable eco-lodges, boutique hotels,
          and authentic Sri Lankan dining experiences.
          Contact places directly to make reservations.
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
        <SearchBar
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search stays, restaurants, or locations..."
        />
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors ${
              typeParam === tab.key
                ? 'bg-eco-ocean text-white shadow-md'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {tab.label}

            <span
              className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                typeParam === tab.key
                  ? 'bg-white/20'
                  : 'bg-gray-100'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* District Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label htmlFor="stay-district-filter" className="text-sm font-medium text-gray-700">District:</label>
        <select
          id="stay-district-filter"
          value={districtParam}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-eco-ocean"
        >
          <option value="all">All Districts</option>
          {districts.map((district) => (
            <option key={district} value={district}>{district}</option>
          ))}
        </select>
      </div>

      {/* Results */}
      {filteredPlaces.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlaces.map((place) => (
            <StayCard
              key={place.id}
              place={place}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm">
          <p className="text-5xl mb-4">🏨</p>

          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            No places found
          </h3>

          <p className="text-gray-500">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      )}

      {/* Booking Information */}
      <div className="mt-10 bg-cyan-50 border border-cyan-200 rounded-xl p-6">
        <h3 className="font-semibold text-cyan-800 mb-2">
          📌 Booking Information
        </h3>

        <p className="text-sm text-cyan-700">
          EcoLanka does not process bookings or payments.
          All reservations are made directly with the property
          or restaurant. Click on any listing to find their
          contact details, phone numbers, and website for
          direct booking.
        </p>
      </div>

    </div>
  );
}


