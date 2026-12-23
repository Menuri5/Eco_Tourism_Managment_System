
/**
 * DestinationsPage - Displays eco-destinations with search and filtering.
 */
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useDestinations, useCategories } from '../../context/GlobalDataContext';
import { HiOutlineMagnifyingGlass } from 'react-icons/hi2';
import DestinationCard from '../../components/DestinationCard';
import districts from '../../data/districts';

export default function DestinationsPage() {
  const { destinations } = useDestinations();
  const { categories } = useCategories();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('rating');
  const [currentPage, setCurrentPage] = useState(1);

  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = searchParams.get('category') || 'all';
  const maxPriceParam = searchParams.get('maxPrice');
  const minRatingParam = searchParams.get('minRating');
  const districtParam = searchParams.get('district') || 'all';

  const selectedCategory = categories.find(
    (category) =>
      String(category.id) === categoryParam ||
      category.slug === categoryParam
  );

  const categoryFilter = selectedCategory
    ? String(selectedCategory.id)
    : 'all';

  // Reset pagination whenever filters or search settings change.
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryParam, maxPriceParam, minRatingParam, districtParam, searchQuery, sortBy]);

  // Update category in the URL.
  const setCategoryFilter = (value) => {
    const next = new URLSearchParams(searchParams);

    if (value === 'all') {
      next.delete('category');
    } else {
      next.set('category', value);
    }

    setSearchParams(next, { replace: true });
  };

  // Update district in the URL.
  const setDistrictFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete('district');
    else next.set('district', value);
    setSearchParams(next, { replace: true });
  };

  // Filter destinations.
  const filteredDestinations = (destinations || [])
    .filter((dest) => {
      const matchesCategory =
        categoryFilter === 'all' ||
        String(dest.categoryId) === categoryFilter;

      const matchesDistrict = districtParam === 'all' || dest.district === districtParam;

      const matchesSearch = (dest.name || '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

      const price = Number(dest.price);
      const matchesPrice =
        !maxPriceParam ||
        (Number.isFinite(price) && price <= Number(maxPriceParam));

      const rating = Number(dest.rating);
      const matchesRating =
        !minRatingParam ||
        (Number.isFinite(rating) && rating >= Number(minRatingParam));

      return (
        matchesCategory &&
        matchesDistrict &&
        matchesSearch &&
        matchesPrice &&
        matchesRating
      );
    })
    .sort((a, b) => {
      if (sortBy === 'rating') {
        return Number(b.rating || 0) - Number(a.rating || 0);
      }

      if (sortBy === 'price_low') {
        return Number(a.price || 0) - Number(b.price || 0);
      }

      if (sortBy === 'price_high') {
        return Number(b.price || 0) - Number(a.price || 0);
      }

      return 0;
    });

  // Pagination.
  const ITEMS_PER_PAGE = 9;
  const totalPages = Math.ceil(
    filteredDestinations.length / ITEMS_PER_PAGE
  );

  const paginatedDestinations = filteredDestinations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <>
      <PageHeader
        title={
          selectedCategory
            ? `${selectedCategory.icon || ''} ${selectedCategory.name}`
            : 'Explore eco-destinations'
        }
        subtitle={`${filteredDestinations.length} destination${
          filteredDestinations.length === 1 ? '' : 's'
        } ${
          selectedCategory
            ? 'in this category'
            : 'across Sri Lanka'
        }. Filter by category, price and rating.`}
      />

      <div className="p-6 max-w-7xl mx-auto space-y-6">

        {/* Search and sorting */}
        <div className="bg-white p-4 rounded-2xl shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#EFE6D2] flex flex-col md:flex-row gap-4 items-center justify-between">

          <div className="relative w-full md:w-96">
            <input
              type="text"
              aria-label="Search destinations"
              placeholder="Search destinations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-eco-ocean"
            />

            <HiOutlineMagnifyingGlass
              className="absolute left-3 top-2.5 text-gray-400"
              size={20}
            />
          </div>

          <div className="flex w-full md:w-auto gap-4 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-eco-ocean"
            >
              <option value="all">All Categories</option>

              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={districtParam}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-eco-ocean"
            >
              <option value="all">All Districts</option>
              {districts.map((district) => (
                <option key={district} value={district}>{district}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-eco-ocean"
            >
              <option value="rating">Top Rated</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Destination results */}
        {paginatedDestinations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedDestinations.map((dest) => (
              <DestinationCard
                key={dest.id}
                destination={dest}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white p-12 rounded-xl shadow-md text-center">
            <p className="text-gray-500">
              No destinations found matching your criteria.
            </p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center space-x-2 mt-8">

            <button
              disabled={currentPage === 1}
              onClick={() =>
                setCurrentPage((prev) => prev - 1)
              }
              className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
            >
              Previous
            </button>

            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i + 1)}
                className={`w-10 h-10 rounded-lg ${
                  currentPage === i + 1
                    ? 'bg-eco-ocean text-white'
                    : 'border border-gray-300 hover:bg-gray-50'
                }`}
              >
                {i + 1}
              </button>
            ))}

            <button
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => prev + 1)
              }
              className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
            >
              Next
            </button>

          </div>
        )}
      </div>
    </>
  );
}

