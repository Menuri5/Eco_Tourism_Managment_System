
/**
 * EnvironmentalDataPage - Displays environmental impact data for destinations.
 */

import React from 'react';
import { useDestinations } from '../../context/GlobalDataContext';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function EnvironmentalDataPage() {
  // Get destinations from the database
  const { destinations } = useDestinations();

  // Check whether a value is valid
  const isValidNumber = (value) =>
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value));

  // Get destinations with actual environmental data
  const dataWithEnv = destinations.filter((d) => {
    const env = d.environmentalData;

    return (
      env &&
      typeof env === 'object' &&
      !Array.isArray(env) &&
      Object.values(env).some(
        (value) => value !== null && value !== undefined && value !== ''
      )
    );
  });

  // Get valid AQI values
  const aqiValues = dataWithEnv
    .map((d) => Number(d.environmentalData.airQuality))
    .filter((value) => Number.isFinite(value) && value >= 0);

  // Get valid biodiversity values
  const bioValues = dataWithEnv
    .map((d) => Number(d.environmentalData.biodiversityIndex))
    .filter(
      (value) =>
        Number.isFinite(value) && value >= 0 && value <= 10
    );

  // Calculate average AQI
  const avgAQI = aqiValues.length
    ? Math.round(
        aqiValues.reduce((sum, value) => sum + value, 0) /
          aqiValues.length
      )
    : null;

  // Calculate average biodiversity score
  const avgBio = bioValues.length
    ? (
        bioValues.reduce((sum, value) => sum + value, 0) /
        bioValues.length
      ).toFixed(1)
    : null;

  // Prepare chart data
  const chartData = dataWithEnv
    .filter((d) => {
      const value = Number(d.environmentalData.biodiversityIndex);

      return (
        isValidNumber(d.environmentalData.biodiversityIndex) &&
        value >= 0 &&
        value <= 10
      );
    })
    .map((d) => ({
      name: d.name,
      Biodiversity: Number(d.environmentalData.biodiversityIndex),
    }));

  // Get AQI badge color
  const getAQIColor = (aqi) => {
    if (
      aqi === null ||
      aqi === undefined ||
      aqi === '' ||
      !Number.isFinite(Number(aqi)) ||
      Number(aqi) < 0
    ) {
      return 'text-gray-500 bg-gray-50';
    }

    const value = Number(aqi);

    if (value <= 50) return 'text-green-600 bg-green-50';
    if (value <= 100) return 'text-amber-600 bg-amber-50';

    return 'text-red-600 bg-red-50';
  };

  // Return the page UI
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">

      {/* Page heading */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">
          Environmental Impact Data
        </h1>

        <p className="text-gray-600 mt-2">
          Transparent tracking of our eco-destinations' environmental health.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Average Air Quality */}
        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <p className="text-gray-500 text-sm mb-2">
            Average Air Quality Index
          </p>

          <p className="text-4xl font-bold text-eco-forest">
            {avgAQI ?? 'N/A'}
          </p>

          <p className="text-xs text-gray-400 mt-2">
            Lower is better
          </p>
        </div>

        {/* Average Biodiversity */}
        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <p className="text-gray-500 text-sm mb-2">
            Avg Biodiversity Score
          </p>

          <p className="text-4xl font-bold text-cyan-600">
            {avgBio ?? 'N/A'}

            <span className="text-xl text-gray-400">
              /10
            </span>
          </p>

          <p className="text-xs text-gray-400 mt-2">
            Higher is better
          </p>
        </div>

        {/* Protected Areas */}
        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <p className="text-gray-500 text-sm mb-2">
            Protected Areas Tracked
          </p>

          <p className="text-4xl font-bold text-gray-800">
            {dataWithEnv.length}
          </p>
        </div>
      </div>

      {/* Biodiversity chart */}
      <div className="bg-white rounded-xl shadow-md p-6">

        <h2 className="text-xl font-bold text-gray-800 mb-6">
          Biodiversity Index by Destination
        </h2>

        {chartData.length > 0 ? (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 30,
                  left: 0,
                  bottom: 50,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval={0}
                  tick={{ fontSize: 12 }}
                />

                <YAxis domain={[0, 10]} />

                <Tooltip
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                />

                <Bar
                  dataKey="Biodiversity"
                  fill="#15803D"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-80 flex items-center justify-center text-gray-500">
            No biodiversity data available.
          </div>
        )}
      </div>

      {/* Detailed environmental metrics */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">

        <h2 className="text-xl font-bold text-gray-800 p-6 border-b border-gray-100">
          Detailed Metrics
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">

            {/* Table header */}
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm">
                <th className="p-4 font-medium">Destination</th>
                <th className="p-4 font-medium">Air Quality (AQI)</th>
                <th className="p-4 font-medium">Biodiversity Index</th>
                <th className="p-4 font-medium">Conservation Status</th>
                <th className="p-4 font-medium">Carbon Footprint</th>
              </tr>
            </thead>

            {/* Table body */}
            <tbody className="divide-y divide-gray-100">

              {dataWithEnv.length > 0 ? (
                dataWithEnv.map((dest) => {
                  const env = dest.environmentalData;

                  return (
                    <tr
                      key={dest.id}
                      className="hover:bg-gray-50"
                    >
                      <td className="p-4 font-medium text-gray-800">
                        {dest.name}
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-2 py-1 rounded text-xs font-bold ${getAQIColor(
                            env.airQuality
                          )}`}
                        >
                          {isValidNumber(env.airQuality)
                            ? env.airQuality
                            : 'N/A'}
                        </span>
                      </td>

                      <td className="p-4 text-gray-600">
                        {isValidNumber(env.biodiversityIndex) &&
                        Number(env.biodiversityIndex) >= 0 &&
                        Number(env.biodiversityIndex) <= 10
                          ? `${env.biodiversityIndex}/10`
                          : 'N/A'}
                      </td>

                      <td className="p-4 text-gray-600">
                        {env.conservationStatus || 'N/A'}
                      </td>

                      <td className="p-4 text-gray-600">
                        {isValidNumber(env.carbonFootprint)
                          ? `${env.carbonFootprint} kg/visitor`
                          : env.carbonFootprint || 'N/A'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan="5"
                    className="p-8 text-center text-gray-500"
                  >
                    No environmental data available for destinations.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
