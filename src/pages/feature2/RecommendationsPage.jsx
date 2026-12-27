
/**
 * RecommendationsPage - API-based destination recommendations.
 * Existing EcoLanka design is preserved.
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDestinations } from '../../context/GlobalDataContext';
import { useCurrency } from '../../context/CurrencyContext';
import { apiRequest } from '../../api/api';
import { HiStar, HiOutlineSparkles } from 'react-icons/hi2';

export default function RecommendationsPage() {
  const { formatTourismPrice } = useCurrency();
  const { destinations } = useDestinations();

  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [personalised, setPersonalised] = useState(false);

  useEffect(() => {
    let active = true;

    const loadRecommendations = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await apiRequest('/recommendations?limit=8');

        if (!active) return;

        const items = (response.data || []).map((d) => {
          const existing = destinations.find(
            (item) => String(item.id) === String(d.id)
          );

          return {
            ...existing,
            id: d.id,
            name: d.name,
            category: d.categories?.name || existing?.category || '',
            location: d.location || existing?.location || '',
            image: existing?.image || d.image_url || '',
            rating: Number(d.rating || 0),
            price: Number(d.price || 0),
            score: Number(d.score || 0),
            reasons: d.reasons || [],
            matched: (d.reasons || []).some(
              (reason) => reason.toLowerCase().includes('interest')
                || reason.toLowerCase().includes('similar')
            ),
            highlights: d.highlights || existing?.highlights || [],
            environmentalData: d.environmental_data || existing?.environmentalData || {},
            isFeatured: !!d.is_featured,
          };
        });

        setRecommended(items);
        setPersonalised(!!response.personalised);
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load recommendations.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRecommendations();

    return () => {
      active = false;
    };
  }, [destinations]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-eco-ocean to-cyan-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold flex items-center">
            <HiOutlineSparkles className="mr-3" />
            Recommended for You
          </h1>

          <p className="mt-2 text-cyan-100 max-w-2xl">
            {personalised
              ? 'Discover sustainable getaways selected based on your interests and saved destinations.'
              : 'Explore our top-rated sustainable getaways, selected from our available destinations.'}
          </p>
        </div>

        <div className="absolute top-[-50%] right-[-10%] w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading recommendations...</p>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5">
          <p className="font-semibold">Unable to load recommendations</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      ) : recommended.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-sm">
          <HiOutlineSparkles className="mx-auto text-4xl text-eco-ocean mb-3" />
          <h2 className="text-lg font-bold text-gray-800">
            No recommendations available
          </h2>
          <p className="text-gray-500 mt-2">
            Please check back when more destinations are available.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {recommended.map((dest) => (
            <Link
              key={dest.id}
              to={`/destinations/${dest.id}`}
              className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden group"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />

                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-bold text-eco-ocean">
                  {dest.category}
                </div>

                {dest.matched && (
                  <div className="absolute bottom-2 left-2 bg-eco-forest text-white px-2 py-1 rounded text-xs font-semibold">
                    Matches your interest
                  </div>
                )}
              </div>

              <div className="p-4">
                <h3 className="font-bold text-gray-800 text-lg mb-1">
                  {dest.name}
                </h3>

                <p className="text-sm text-gray-500 mb-3">
                  {dest.location}
                </p>

                <div className="flex justify-between items-center mt-4">
                  <span className="flex items-center text-sm font-medium">
                    <HiStar className="text-amber-500 mr-1" />
                    {dest.rating.toFixed(1)}
                  </span>

                  <span className="font-bold text-gray-800">
                    {formatTourismPrice(dest.price)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

