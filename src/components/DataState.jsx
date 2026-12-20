import React from 'react';

/**
 * Shows a loading or error message for pages that load data from the API.
 * Renders nothing when the data is ready, so a page can do:
 *   const state = <DataState loading={loading} error={error} onRetry={reload} />;
 *   if (loading || error) return state;
 */
export default function DataState({ loading, error, onRetry }) {
  if (loading) {
    return <div className="p-12 text-center text-gray-500">Loading data...</div>;
  }
  if (error) {
    return (
      <div className="p-12 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="bg-eco-ocean text-white px-4 py-2 rounded-lg hover:bg-cyan-800"
          >
            Try again
          </button>
        )}
      </div>
    );
  }
  return null;
}