/**
 * RecommendationsPage - preference-based destination recommendations.
 * Destinations come from the database; each one is scored against the
 * categories the user picked at sign-up, plus rating and eco data.
 */
import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDestinations } from '../../context/GlobalDataContext';
import { HiStar, HiOutlineSparkles } from 'react-icons/hi2';


const PREFERENCE_CATEGORY_MAP = {
  wildlife: ['wildlife safari'],
  nature: ['rainforest trails'],
  beaches: ['marine & coastal'],
  cultural: ['cultural heritage'],
  adventure: ['adventure sports'],
};


// Higher score = better match

function scoreOf(dest, preferences) {
  const cat = String(dest.category || '').toLowerCase().trim();

  const text = `${cat} ${dest.name || ''} ${
    (dest.highlights || []).join(' ')
  }`.toLowerCase();

  let score = 0;
  let matched = null;

  preferences.forEach((p) => {
    const pref = String(p || '').toLowerCase().trim();

    if (!pref) return;

    const mappedCategories =
      PREFERENCE_CATEGORY_MAP[pref] || [];

    const categoryMatch =
      mappedCategories.includes(cat) ||
      (cat !== '' &&
        (cat.includes(pref) || pref.includes(cat)));

    if (categoryMatch) {
      score += 50;
      matched = matched || p;
    } else if (text.includes(pref)) {
      score += 20;
      matched = matched || p;
    }
  });

  score += (Number(dest.rating) || 0) * 4;
  score +=
    (Number(dest.environmentalData?.biodiversityIndex) || 0) * 2;

  if (dest.isFeatured) score += 5;

  return { score, matched };
}

export default function RecommendationsPage() {
  const { user } = useAuth();
  const { destinations, loading } = useDestinations();
  const preferences = Array.isArray(user?.preferences) ? user.preferences : [];

    const recommended = useMemo(() => {
    const scored = destinations
      .map((d) => ({ ...d, ...scoreOf(d, preferences) }))
      .sort((a, b) => b.score - a.score);
    // If the user picked interests, show only matching destinations.
    // With no interests (or no matches) fall back to the top-rated ones.
    const matches = scored.filter((d) => d.matched);
    return (matches.length > 0 ? matches : scored).slice(0, 8);
  }, [destinations, preferences]);
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-eco-ocean to-cyan-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold flex items-center"><HiOutlineSparkles className="mr-3" /> Recommended for You</h1>
          <p className="mt-2 text-cyan-100 max-w-2xl">
            {preferences.length > 0
              ? `Based on your interest in ${preferences.join(', ')}, we picked these sustainable getaways for you.`
              : 'Here are our top-rated sustainable getaways. Add travel interests to your profile for more personal picks.'}
          </p>
        </div>
        <div className="absolute top-[-50%] right-[-10%] w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
      </div>

      {loading && recommended.length === 0 ? (
        <p className="text-gray-500">Loading recommendations...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {recommended.map((dest) => (
            <Link key={dest.id} to={`/destinations/${dest.id}`} className="bg-white rounded-xl shadow-md hover:shadow-lg transition-shadow overflow-hidden group">
              <div className="relative h-48 overflow-hidden">
                <img src={dest.image} alt={dest.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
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
                <h3 className="font-bold text-gray-800 text-lg mb-1">{dest.name}</h3>
                <p className="text-sm text-gray-500 mb-3">{dest.location}</p>
                <div className="flex justify-between items-center mt-4">
                  <span className="flex items-center text-sm font-medium"><HiStar className="text-amber-500 mr-1" /> {dest.rating}</span>
                  <span className="font-bold text-gray-800">{Number(dest.price) > 0 ? `$${dest.price}` : 'Free'}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}