import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HiOutlineClock } from 'react-icons/hi2';
import { fetchActivity } from '../../api/api';

const typeStyles = {
  review: 'bg-blue-100 text-blue-700',
  favourite: 'bg-pink-100 text-pink-700',
  volunteer: 'bg-green-100 text-green-700',
  donation: 'bg-amber-100 text-amber-700',
  chat: 'bg-cyan-100 text-cyan-700',
};

const typeLabels = {
  review: 'Review',
  favourite: 'Favourite',
  volunteer: 'Volunteer',
  donation: 'Donation',
  chat: 'AI Chat',
};

export default function ActivityHistoryPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadActivity = async () => {
      try {
        setLoading(true);
        const data = await fetchActivity();
        if (active) setActivities(data);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load activity history.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadActivity();
    return () => { active = false; };
  }, []);

  const formatDate = (value) => {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 rounded-xl bg-cyan-100 text-eco-ocean">
            <HiOutlineClock className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
              Activity History
            </h1>
            <p className="text-gray-600">
              View your recent activities on EcoLanka.
            </p>
          </div>
        </div>
      </div>

      {loading && (
        <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500">
          Loading your activity history...
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && activities.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-10 text-center">
          <HiOutlineClock className="text-4xl text-gray-300 mx-auto mb-3" />
          <h2 className="font-semibold text-gray-800 mb-1">No activities yet</h2>
          <p className="text-sm text-gray-500">
            Your reviews, requests and conversations will appear here.
          </p>
          <Link
            to="/destinations"
            className="inline-block mt-4 bg-eco-ocean text-white px-5 py-2 rounded-lg hover:bg-cyan-800"
          >
            Explore Destinations
          </Link>
        </div>
      )}

      {!loading && !error && activities.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
          {activities.map((activity) => (
            <div key={activity.id} className="p-4 md:p-5 flex gap-4">
              <div className="shrink-0 pt-1">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                  <HiOutlineClock className="text-xl" />
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="font-semibold text-gray-800">
                    {activity.title}
                  </h2>
                  <span className={`text-xs px-2 py-1 rounded-full ${typeStyles[activity.type] || 'bg-gray-100 text-gray-600'}`}>
                    {typeLabels[activity.type] || 'Activity'}
                  </span>
                </div>

                <p className="text-sm text-gray-600">
                  {activity.description}
                </p>

                {activity.status && (
                  <p className="text-xs text-gray-500 mt-1 capitalize">
                    Status: {activity.status}
                  </p>
                )}

                <p className="text-xs text-gray-400 mt-2">
                  {formatDate(activity.created_at)}
                </p>
              </div>

              {activity.link && (
                <div className="shrink-0 self-center">
                  <Link
                    to={activity.link}
                    className="text-sm font-medium text-eco-ocean hover:underline"
                  >
                    View
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
