
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCampaigns } from '../../context/GlobalDataContext';
import {
  HiOutlineMapPin,
  HiOutlineMagnifyingGlass,
  HiOutlineArrowRight,
  HiOutlineHeart
} from 'react-icons/hi2';

export default function CampaignsPage() {
  const { campaigns = [] } = useCampaigns();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(
    () => ['All', ...new Set(campaigns.map(c => c.category).filter(Boolean))],
    [campaigns]
  );

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(campaign => {
      const query = search.toLowerCase();
      const matchesSearch =
        (campaign.title || '').toLowerCase().includes(query) ||
        (campaign.location || '').toLowerCase().includes(query) ||
        (campaign.description || '').toLowerCase().includes(query);

      const matchesCategory =
        category === 'All' || campaign.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [campaigns, search, category]);

  return (
    <div className="min-h-screen bg-[#f8faf7]">
      <section className="relative overflow-hidden bg-[#103b2b] text-white">
        <div className="absolute inset-0 bg-gradient-to-r from-[#103b2b] via-[#164b35] to-[#28664a] opacity-95" />

        <div className="relative max-w-7xl mx-auto px-6 py-20 md:py-24">
          <span className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm mb-6">
            <HiOutlineHeart className="h-5 w-5" />
            Make a Difference
          </span>

          <h1 className="text-4xl md:text-6xl font-bold max-w-3xl leading-tight">
            Support a Greener Sri Lanka
          </h1>

          <p className="text-white/80 text-lg mt-5 max-w-2xl leading-relaxed">
            Discover conservation and community projects across Sri Lanka.
            Join hands with local communities and help protect our natural heritage.
          </p>

          <div className="mt-8 text-sm text-white/80">
            Explore our active environmental and community campaigns.
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/volunteer-registration"
            className="flex items-center justify-center gap-2 bg-[#164b35] hover:bg-green-800 text-white py-4 px-5 rounded-xl font-semibold transition-colors"
          >
            <HiOutlineHeart className="h-5 w-5" />
            Volunteer Registration
          </Link>

          <Link
            to="/donation-request"
            className="flex items-center justify-center gap-2 bg-white border border-green-700 text-green-800 hover:bg-green-50 py-4 px-5 rounded-xl font-semibold transition-colors"
          >
            <HiOutlineHeart className="h-5 w-5" />
            Donation Request
          </Link>

          <Link
            to="/my-requests"
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-800 hover:bg-gray-50 py-4 px-5 rounded-xl font-semibold transition-colors"
          >
            My Requests
            <HiOutlineArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
          <div>
            <p className="text-sm font-semibold text-eco-ocean uppercase tracking-wider">
              Get Involved
            </p>
            <h2 className="text-3xl font-bold text-gray-900 mt-2">
              Explore Campaigns
            </h2>
            <p className="text-gray-500 mt-2">
              Find a project that matters to you.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search campaigns..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-eco-ocean"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map(item => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${
                category === item
                  ? 'bg-[#164b35] text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-green-700'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
            <HiOutlineHeart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800">
              No campaigns found
            </h3>
            <p className="text-gray-500 mt-2">
              Try another search term or category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredCampaigns.map(campaign => {
              const goal = Number(campaign.goal) || 0;
              const raised = Number(campaign.raised) || 0;
              const progress = goal > 0
                ? Math.min(100, (raised / goal) * 100)
                : 0;

              return (
                <article
                  key={campaign.id}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={campaign.image || 'https://picsum.photos/seed/ecolanka-campaign/800/500'}
                      alt={campaign.title || 'Campaign'}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />

                    <span className="absolute top-4 left-4 bg-green-700 text-white text-xs font-semibold px-3 py-2 rounded-full">
                      {campaign.category || 'Campaign'}
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                      <HiOutlineMapPin className="h-4 w-4 text-eco-ocean" />
                      {campaign.location || 'Sri Lanka'}
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-3">
                      {campaign.title}
                    </h3>

                    <p className="text-gray-600 text-sm leading-relaxed min-h-[60px]">
                      {campaign.shortDescription ||
                        campaign.description?.slice(0, 130) ||
                        'Discover this environmental and community project.'}
                    </p>

                    <div className="mt-6">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="font-semibold text-gray-800">
                          LKR ${raised.toLocaleString()} raised
                        </span>
                        <span className="text-gray-500">
                          {progress.toFixed(0)}%
                        </span>
                      </div>

                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-600 rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <p className="text-xs text-gray-500 mt-2">
                        Goal: LKR ${goal.toLocaleString()}
                      </p>
                    </div>

                    <Link
                      to={`/campaigns/${campaign.id}`}
                      className="mt-6 flex items-center justify-center gap-2 w-full bg-[#164b35] hover:bg-green-800 text-white py-3 rounded-xl font-semibold transition-colors"
                    >
                      Explore Campaign
                      <HiOutlineArrowRight className="h-5 w-5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}


