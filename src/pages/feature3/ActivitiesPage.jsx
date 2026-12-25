/**
 * ActivitiesPage - List of activities for a specific destination.
 */
import React from 'react';
import { useCurrency } from '../../context/CurrencyContext';
import { useParams, Link } from 'react-router-dom';
import { useDestinations } from '../../context/GlobalDataContext';

export default function ActivitiesPage() {
  const { formatTourismPrice } = useCurrency();
  // Get the destination 'id' from the URL parameters using react-router-dom
  const { id } = useParams();
  const { destinations, loading } = useDestinations(); // from the database
  
  // Find the matching destination from the mock data array, parsing id string to integer
  const dest = destinations.find(d => d.id === parseInt(id));

  // Render a fallback 'Not Found' view if the destination ID doesn't exist
  if (!dest && loading) {
    return <div className="p-12 text-center text-gray-500">Loading...</div>;
  }

  if (!dest) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold text-gray-800">Destination not found</h2>
        <Link to="/destinations" className="text-eco-ocean mt-4 inline-block">Return to Destinations</Link>
      </div>
    );
  }

  // Helper function to return badge background/text color classes based on difficulty level
  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'moderate': return 'bg-amber-100 text-amber-800';
      case 'challenging': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header section with back button and destination name */}
      <div>
        <Link to={`/destinations/${dest.id}`} className="text-eco-ocean hover:underline text-sm mb-4 inline-block">&larr; Back to {dest.name}</Link>
        <h1 className="text-3xl font-bold text-gray-800">Activities at {dest.name}</h1>
        <p className="text-gray-600 mt-2">Discover eco-friendly and exciting things to do during your stay.</p>
      </div>

      {/* Grid container to map and display each available activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {dest.activities && dest.activities.length > 0 ? (
          dest.activities.map(activity => (
            // Individual activity card
            <div key={activity.id} className="bg-white rounded-xl shadow-md p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-2">
                {/* Activity title, duration, and colored difficulty badge */}
                <h3 className="text-xl font-bold text-gray-800">{activity.name}</h3>
                <div className="flex flex-wrap gap-2 text-sm text-gray-600">
                  <span className="bg-gray-100 px-2 py-1 rounded">{activity.duration}</span>
                  <span className={`px-2 py-1 rounded font-medium ${getDifficultyColor(activity.difficulty)}`}>{activity.difficulty}</span>
                </div>
              </div>
              {/* Activity price display and book now button */}
              <div className="text-right w-full sm:w-auto">
                <p className="text-2xl font-bold text-eco-ocean mb-3">{formatTourismPrice(activity.price)}</p>
                <button className="w-full sm:w-auto bg-eco-ocean hover:bg-cyan-800 text-white px-6 py-2 rounded-lg font-medium transition-colors">
                  Book Now
                </button>
              </div>
            </div>
          ))
        ) : (
          /* Fallback message if no activities are available for the destination */
          <div className="col-span-full bg-white p-8 rounded-xl shadow-md text-center">
            <p className="text-gray-500">No activities listed for this destination yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
