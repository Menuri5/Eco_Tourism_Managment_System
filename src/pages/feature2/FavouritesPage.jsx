/**
 * FavouritesPage - Displays the logged-in user's saved destinations (from the API).
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/api';
import { useDestinations } from '../../context/GlobalDataContext';
import { HiHeart, HiStar } from 'react-icons/hi2';

export default function FavouritesPage() {
  const { destinations } = useDestinations();
  const [favouriteIds, setFavouriteIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiRequest('/favourites')
      .then((res) => { if (!cancelled) setFavouriteIds(res.data.map((f) => f.destination_id)); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Keep only destinations the user has saved
  const favouriteDestinations = destinations.filter((d) => favouriteIds.includes(d.id));

  const removeFavourite = async (id) => {
    const previous = favouriteIds;
    setFavouriteIds((ids) => ids.filter((x) => x !== id));
    try {
      await apiRequest(`/favourites/${id}`, { method: 'DELETE' });
    } catch (e) {
      setFavouriteIds(previous);
      setError(e.message);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-800">My Favourites</h1>
        <p className="text-gray-600 mt-2">Your curated list of dream eco-destinations.</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">{error}</div>}

      {loading ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center text-gray-500">Loading your favourites...</div>
      ) : favouriteDestinations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favouriteDestinations.map((dest) => (
            <div key={dest.id} className="bg-white rounded-xl shadow-md overflow-hidden group relative">
              <Link to={`/destinations/${dest.id}`}>
                <div className="h-48 overflow-hidden">
                  <img src={dest.image} alt={dest.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
              </Link>
              {/* Remove from favourites */}
              <button
                type="button"
                onClick={() => removeFavourite(dest.id)}
                title="Remove from favourites"
                className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-md text-red-500 hover:text-red-600 transition-colors"
              >
                <HiHeart size={20} />
              </button>
              <div className="p-4">
                <Link to={`/destinations/${dest.id}`}>
                  <h3 className="font-bold text-gray-800 text-lg hover:text-eco-ocean transition-colors">{dest.name}</h3>
                </Link>
                <p className="text-sm text-gray-500 mb-3">{dest.location}</p>
                <div className="flex justify-between items-center">
                  <span className="flex items-center text-sm font-medium"><HiStar className="text-amber-500 mr-1" /> {dest.rating}</span>
                  <span className="text-sm bg-eco-ocean/10 text-eco-ocean px-2 py-1 rounded">{dest.category}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md p-16 text-center">
          <HiHeart className="mx-auto text-gray-200 mb-4" size={64} />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">No favourites yet</h2>
          <p className="text-gray-500 mb-6">Start exploring and save destinations you'd like to visit later.</p>
          <Link to="/destinations" className="bg-eco-ocean hover:bg-cyan-800 text-white px-6 py-3 rounded-lg font-medium transition-colors">
            Explore Destinations
          </Link>
        </div>
      )}
    </div>
  );
}