/**
 * Live wrapper around WeatherAlert.
 *
 * WeatherAlert itself stays a pure presentational component (it just renders
 * whatever props it is given). This wrapper is the one that talks to the API,
 * so the two concerns stay separate and WeatherAlert remains easy to reuse.
 */
import React, { useEffect, useState } from 'react';
import WeatherAlert from './WeatherAlert';
import { fetchDestinationWeather } from '../api/api';

export default function LiveWeatherAlert({ destinationId, fallbackLocation }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Guards against a state update after the component unmounts, which would
    // otherwise warn when a user navigates away mid-request.
    let active = true;

    setLoading(true);
    fetchDestinationWeather(destinationId)
      .then((data) => {
        if (active) setWeather(data);
      })
      .catch(() => {
        // fetchDestinationWeather already swallows "not configured" and
        // provider errors; anything else still should not break the page.
        if (active) setWeather(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [destinationId]);

  if (loading) {
    return (
      <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50 border-gray-200 animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-gray-200" />
          <div>
            <div className="h-3 w-24 bg-gray-200 rounded" />
            <div className="h-2 w-16 bg-gray-200 rounded mt-2" />
          </div>
        </div>
        <div className="h-5 w-12 bg-gray-200 rounded" />
      </div>
    );
  }

  // Weather is a nice-to-have: when it is unavailable, show nothing rather
  // than an error box on a tourist-facing page.
  if (!weather) return null;

  return (
    <WeatherAlert
      location={weather.location || fallbackLocation}
      temperature={`${weather.temperature}°C`}
      condition={weather.condition}
    />
  );
}
