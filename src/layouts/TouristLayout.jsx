/**
 * TouristLayout component for the EcoLanka project.
 * Provides the layout for authenticated tourists, including a sidebar.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ChatbotWidget from '../components/ChatbotWidget';
import TouristSidebar from '../components/TouristSidebar';
import { HiBars3 } from 'react-icons/hi2';

export default function TouristLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const [, setSearchParams] = useSearchParams();

  const [maxPrice, setMaxPrice] = useState(500);
  const [minRating, setMinRating] = useState(0);

  // Separate filter states for Stays & Dining.
  const [stayTypes, setStayTypes] = useState([]);
  const [stayPriceRange, setStayPriceRange] = useState('any');
  const [stayMinRating, setStayMinRating] = useState(0);
  const [staySearchQuery, setStaySearchQuery] = useState('');
  const [stayActiveFilter, setStayActiveFilter] = useState('all');

  const isStaysPage = location.pathname === '/stays';

  const isDestinationsPage =
    location.pathname === '/destinations';

  // Read selected categories directly from the URL.
  const categoryIds = useMemo(() => {
    if (!isDestinationsPage) return [];

    return [...new Set(
      new URLSearchParams(location.search)
        .getAll('category')
        .filter(Boolean)
    )];
  }, [isDestinationsPage, location.search]);

  // Keep the URL synchronized with category selections.
  const setCategoryIds = (update) => {
    setSearchParams((previousParams) => {
      const nextParams = new URLSearchParams(previousParams);

      const previousIds = [...new Set(
        previousParams.getAll('category').filter(Boolean)
      )];

      const nextIds =
        typeof update === 'function'
          ? update(previousIds)
          : update;

      nextParams.delete('category');

      nextIds.forEach((id) => {
        nextParams.append('category', String(id));
      });

      return nextParams;
    }, { replace: true });
  };

  // Reset price and rating when entering or leaving destinations.
  useEffect(() => {
    setMaxPrice(500);
    setMinRating(0);
  }, [isDestinationsPage]);

  const destinationFilters = {
    categoryIds,
    setCategoryIds,
    maxPrice,
    setMaxPrice,
    minRating,
    setMinRating,
  };
  const clearStaysFilters = () => {
    setStayTypes([]);
    setStayPriceRange('any');
    setStayMinRating(0);
    setStaySearchQuery('');
    setStayActiveFilter('all');
  };

  const staysFilters = {
    stayTypes,
    setStayTypes,
    stayPriceRange,
    setStayPriceRange,
    stayMinRating,
    setStayMinRating,
    staySearchQuery,
    setStaySearchQuery,
    stayActiveFilter,
    setStayActiveFilter,
    clearStaysFilters,
  };

  // Reset stays filters when entering or leaving the page.
  useEffect(() => {
    setStayTypes([]);
    setStayPriceRange('any');
    setStayMinRating(0);
    setStaySearchQuery('');
    setStayActiveFilter('all');
  }, [isStaysPage]);

  const showSidebar = location.pathname === '/destinations' || location.pathname === '/stays';

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <div className="flex flex-1 relative">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && showSidebar && (
          <div
            className="fixed inset-0 bg-black/50 z-20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          ></div>
        )}

        {/* Sidebar */}
        {showSidebar && (
          <div className={`fixed inset-y-0 left-0 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 transition duration-200 ease-in-out z-30 w-72 bg-white shadow-md flex-shrink-0`}>
            <TouristSidebar
              destinationFilters={
                isDestinationsPage ? destinationFilters : null
              }
              staysFilters={
                isStaysPage ? staysFilters : null
              }
            />
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-6 bg-gray-50 overflow-auto w-full">
          {showSidebar && (
            <button
              className="md:hidden mb-4 p-2 rounded-md bg-white shadow text-gray-600 hover:text-eco-ocean focus:outline-none"
              onClick={() => setSidebarOpen(true)}
            >
              <HiBars3 className="h-6 w-6" />
            </button>
          )}
          <Outlet
            context={
              isStaysPage ? staysFilters : destinationFilters
            }
          />
        </main>
      </div>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}
