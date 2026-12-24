/**
 * HomePage component for the EcoLanka project.
 * The main landing page featuring hero section, featured destinations, categories, and campaigns.
 */
// Import React so this file can use JSX
import React, { useEffect, useState } from 'react';
// Link is used for navigation buttons without reloading the page
import { Link } from 'react-router-dom';
import TouristMap from '../../TouristMap';
// Review data loaded from a local data file (used in the Testimonials section)
import { reviews } from '../../data/reviews';
// Reusable card components shared with other pages
import DestinationCard from '../../components/DestinationCard';
import CategoryCard from '../../components/CategoryCard';
import CampaignCard from '../../components/CampaignCard';
// Search bar component shown inside the hero section
import SearchBar from '../../components/SearchBar';
// Icons used in the "Why Travel With EcoLanka" section
import { HiOutlineGlobeAlt, HiOutlineUserGroup, HiOutlineHeart } from 'react-icons/hi2';
// Local photos (always available, no external image host needed) used in the hero
import cultural from '../../assets/cultural.jpg';
import coastal from '../../assets/coastal.jpg';
import wildlife from '../../assets/wildlife.jpg';
// Custom hooks that give access to shared destinations, categories and campaigns data from GlobalDataContext
import { useDestinations, useCategories, useCampaigns } from '../../context/GlobalDataContext';
import { apiRequest } from '../../api/api';

// Soft wave used to blend one section into the next (echoes the water in the logo)
function Wave({ fill, flip = false, className = '' }) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full h-[40px] md:h-[72px] ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <path d="M0 40 C240 90 480 0 720 40 C960 80 1200 10 1440 40 V80 H0 Z" fill={fill} />
    </svg>
  );
}

// HomePage component - the main landing page of the website
export default function HomePage() {
  // Get the full lists of destinations, categories and campaigns from the global context
  const { destinations } = useDestinations();
  const { categories } = useCategories();
  const { campaigns } = useCampaigns();

  const [conservationAlerts, setConservationAlerts] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadAlerts = async () => {
      try {
        const response = await apiRequest('/conservation-alerts', { auth: false });
        if (isMounted) {
          setConservationAlerts((response.data || []).filter(a => (a.title || "").toLowerCase() !== "hight" && !/^h{5,}$/i.test(a.message || "")).slice(0, 3));
        }
      } catch (error) {
        console.warn('Could not load conservation alerts:', error.message);
      }
    };

    loadAlerts();
    return () => { isMounted = false; };
  }, []);

  const newDestinations = destinations.filter(d => !/^QA-DEST-/i.test(d.name || "")).slice(-3).reverse();
  const latestCampaigns = campaigns.filter(c => c.isActive).slice(0, 3);

  // Only destinations marked as featured, limited to the first 4
  const featuredDestinations = destinations.filter(d => d.isFeatured).slice(0, 4);
  // Only campaigns that are currently active, limited to the first 3
  const activeCampaigns = campaigns.filter(c => c.isActive).slice(0, 3);
  // Only reviews rated 4 stars or higher, limited to the first 3
  const topReviews = reviews.filter(r => r.rating >= 4).slice(0, 3);

  return (
    <div className="flex flex-col min-h-screen bg-[#FFFDF7]">
      {/* ------------------------------------------------------------------ */}
      {/* Hero: headline + search on the left, leaf-shaped photos on the right */}
      {/* (the leaf shape and the coral sun both come from the EcoLanka logo)  */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF3DF] via-[#FFFAF0] to-[#EAF4DE]">
        {/* the sun */}
        <div className="pointer-events-none absolute -top-20 right-[4%] h-[260px] w-[260px] md:h-[420px] md:w-[420px] rounded-full bg-[#F6A27C]/80" aria-hidden="true"></div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 pt-12 pb-20 lg:grid-cols-[0.95fr_1.1fr] lg:px-8 lg:pt-16 lg:pb-28">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight text-eco-forest md:text-7xl">
              See Sri Lanka.<br />Leave it better.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-700">
              Leopards at dawn, turtles on the beach, rainforest trails and ancient cities, with local guides and stays that put money back into conservation.
            </p>

            <div className="mt-8 max-w-xl rounded-2xl bg-white p-3 shadow-[0_10px_40px_rgba(28,61,31,0.12)] ring-1 ring-[#E4EFD5]">
              <SearchBar />
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/destinations" className="rounded-full bg-eco-ocean px-8 py-3.5 text-center text-lg font-bold text-white shadow-lg shadow-eco-ocean/25 hover:bg-eco-forest">
                Explore destinations
              </Link>
              <Link to="/campaigns" className="rounded-full bg-white px-8 py-3.5 text-center text-lg font-bold text-eco-forest ring-2 ring-eco-forest/15 hover:ring-eco-forest/40">
                Join a campaign
              </Link>
            </div>
          </div>

          {/* leaf-shaped photos */}
          <div className="relative mx-auto h-[400px] w-full max-w-[580px] md:h-[600px]">
            <div className="leaf absolute right-0 top-0 h-[88%] w-[90%] overflow-hidden shadow-[0_20px_60px_rgba(28,61,31,0.25)]">
              <img src={cultural} alt="Sigiriya rock fortress rising above the forest" className="h-full w-full object-cover" />
            </div>
            <div className="leaf-alt absolute bottom-0 left-0 h-[42%] w-[40%] overflow-hidden border-[6px] border-[#FFFAF0] shadow-[0_16px_40px_rgba(28,61,31,0.22)]">
              <img src={coastal} alt="Palm-fringed beach on the south coast" className="h-full w-full object-cover" />
            </div>
            <div className="leaf absolute bottom-[2%] right-[1%] h-[26%] w-[27%] overflow-hidden border-[5px] border-[#FFFAF0] shadow-[0_12px_30px_rgba(28,61,31,0.2)]">
              <img src={wildlife} alt="Safari jeep and a wild elephant" className="h-full w-full object-cover" />
            </div>
            <span className="absolute left-[6%] top-[10%] rounded-full bg-white px-4 py-2 text-sm font-bold text-eco-forest shadow-lg">
              Sigiriya, Matale
            </span>
          </div>
        </div>
        <Wave fill="#FFFDF7" className="absolute bottom-[-1px] left-0" />
      </section>

      {/* Category shortcuts: each one opens the destinations list already filtered */}
      {categories.length > 0 && (
        <section className="mx-auto w-full max-w-7xl px-6 pt-2 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="mr-1 text-sm font-semibold text-gray-600">Browse by interest</span>
            {categories.slice(0, 6).map(category => (
              <Link
                key={category.id}
                to={`/destinations?category=${category.slug || category.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#EAF4DE] px-4 py-2 text-sm font-bold text-eco-forest hover:bg-eco-ocean hover:text-white"
              >
                <span aria-hidden="true">{category.icon}</span>
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Destinations */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 lg:px-8">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-eco-forest md:text-4xl">Featured eco-destinations</h2>
            <p className="mt-2 text-gray-600">Hand-picked places where visiting helps protect the landscape.</p>
          </div>
          <Link to="/destinations" className="hidden whitespace-nowrap rounded-full bg-[#EAF4DE] px-5 py-2.5 font-bold text-eco-forest hover:bg-eco-ocean hover:text-white sm:block">
            View all destinations
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featuredDestinations.map(destination => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
        <div className="mt-6 text-center sm:hidden">
          <Link to="/destinations" className="font-bold text-eco-ocean hover:underline">View all destinations</Link>
        </div>
      </section>

      {/* Latest Updates */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 lg:px-8">
        <div className="mb-10 text-center">
          <span className="font-bold uppercase tracking-[0.2em] text-eco-ocean">Stay connected</span>
          <h2 className="mt-2 text-3xl font-extrabold text-eco-forest md:text-4xl">Latest Updates</h2>
          <p className="mt-3 text-gray-600">Discover new places, conservation news and ways to make a difference.</p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-3">
          {/* New Destinations */}
          <div className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#E4EFD5]">
            <h3 className="mb-5 text-xl font-bold text-eco-forest">New Destinations</h3>
            <div className="space-y-3">
              {newDestinations.length > 0 ? newDestinations.map(destination => (
                <Link key={destination.id} to={`/destinations/${destination.id}`} className="flex items-center gap-3 rounded-xl bg-[#F5F8EF] p-3 transition hover:bg-[#EAF4DE]">
                  <img src={destination.image} alt={destination.name} className="h-[76px] w-[76px] shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <p className="font-bold text-eco-forest">{destination.name}</p>
                    <p className="mt-1 text-sm text-gray-600">{destination.location || destination.district || 'Sri Lanka'}</p>
                  </div>
                </Link>
              )) : <p className="text-sm text-gray-500">No destinations available yet.</p>}
            </div>
            <Link to="/destinations" className="mt-5 inline-block font-bold text-eco-ocean hover:underline">Explore all destinations &rarr;</Link>
          </div>

          {/* Conservation Alerts */}
          <div className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#E4EFD5]">
            <h3 className="mb-5 text-xl font-bold text-eco-forest">Conservation Alerts</h3>
            <div className="space-y-3">
              {conservationAlerts.length > 0 ? conservationAlerts.map((alert, index) => (
                <div key={alert.id || index} className="flex items-center gap-3 rounded-xl bg-[#F5F8EF] p-3">
                  <img src={wildlife} alt="Sri Lankan wildlife conservation" className="h-[76px] w-[76px] shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <span className={`mb-1 inline-block rounded-full px-2 py-1 text-xs font-bold ${alert.severity === 'critical' ? 'bg-red-100 text-red-700' : alert.severity === 'warning' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                      {alert.severity || 'Information'}
                    </span>
                    <p className="font-bold text-eco-forest">{alert.title || 'Conservation update'}</p>
                    <p className="mt-1 text-sm text-gray-600">{alert.message || alert.description || ''}</p>
                    {alert.location && <p className="mt-1 text-xs text-gray-500">{alert.location}</p>}
                    {alert.destination_id && <Link to={`/destinations/${alert.destination_id}`} className="mt-1 inline-block text-sm font-bold text-eco-ocean hover:underline">View destination &rarr;</Link>}
                  </div>
                </div>
              )) : (
                <div className="flex items-center gap-3 rounded-xl bg-[#F5F8EF] p-3">
                  <img src={wildlife} alt="Sri Lankan wildlife" className="h-[76px] w-[76px] shrink-0 rounded-xl object-cover" />
                  <p className="text-sm text-gray-600">No active conservation alerts at the moment.</p>
                </div>
              )}
            </div>
            <Link to="/destinations" className="mt-5 inline-block font-bold text-eco-ocean hover:underline">Explore destinations &rarr;</Link>
          </div>

          {/* Latest Campaigns */}
          <div className="rounded-3xl bg-white p-5 shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#E4EFD5]">
            <h3 className="mb-5 text-xl font-bold text-eco-forest">Latest Campaigns</h3>
            <div className="space-y-3">
              {latestCampaigns.length > 0 ? latestCampaigns.map(campaign => (
                <Link key={campaign.id} to={`/campaigns/${campaign.id}`} className="flex items-center gap-3 rounded-xl bg-[#F5F8EF] p-3 transition hover:bg-[#EAF4DE]">
                  <img src={campaign.image} alt={campaign.title} className="h-[76px] w-[76px] shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0">
                    <p className="font-bold text-eco-forest">{campaign.title || campaign.name}</p>
                    <p className="mt-1 text-sm text-gray-600">{campaign.location || campaign.category || 'EcoLanka campaign'}</p>
                  </div>
                </Link>
              )) : <p className="text-sm text-gray-500">No active campaigns available.</p>}
            </div>
            <Link to="/campaigns" className="mt-5 inline-block font-bold text-eco-ocean hover:underline">View all campaigns &rarr;</Link>
          </div>
        </div>
      </section>
      {/* Interactive Tourist Map */}
      <section className="w-full bg-[#EAF4DE]">
        <Wave fill="#FFFDF7" flip className="-mt-px" />
        <div className="mx-auto max-w-7xl px-6 pb-16 pt-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-extrabold text-eco-forest md:text-4xl">Find your place on the map</h2>
            <p className="mt-2 text-gray-700">Every marker is an eco-destination. Tap one to see what's there and how to get involved.</p>
          </div>
          <div className="overflow-hidden rounded-3xl shadow-[0_16px_50px_rgba(28,61,31,0.15)] ring-4 ring-white">
            <TouristMap />
          </div>
        </div>
        <Wave fill="#FFFDF7" className="-mb-px" />
      </section>

      {/* Explore by Category */}
      <section className="w-full px-6 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-3xl font-extrabold text-eco-forest md:text-4xl">Explore by category</h2>
            <p className="mt-2 text-gray-600">Whatever you love, there is a way to enjoy it without harming it.</p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.slice(0, 6).map(category => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* Why EcoLanka */}
      <section className="mx-auto w-full max-w-7xl px-6 pb-20 lg:px-8">
        <h2 className="mb-12 max-w-2xl text-3xl font-extrabold text-eco-forest md:text-4xl">Travel that gives something back</h2>
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <div className="leaf mb-5 flex h-20 w-20 items-center justify-center bg-[#CFE8DC] text-eco-forest">
              <HiOutlineGlobeAlt className="h-9 w-9" />
            </div>
            <h3 className="mb-2 text-xl font-bold text-eco-forest">Low-impact by default</h3>
            <p className="leading-relaxed text-gray-600">Every destination is checked against environmental standards so your trip leaves a small footprint.</p>
          </div>
          <div>
            <div className="leaf-alt mb-5 flex h-20 w-20 items-center justify-center bg-[#E4EFD5] text-eco-forest">
              <HiOutlineUserGroup className="h-9 w-9" />
            </div>
            <h3 className="mb-2 text-xl font-bold text-eco-forest">Guided by locals</h3>
            <p className="leading-relaxed text-gray-600">Book guides who live here, know the trails, and keep the income in their own communities.</p>
          </div>
          <div>
            <div className="leaf mb-5 flex h-20 w-20 items-center justify-center bg-[#FDE0CE] text-[#C2562B]">
              <HiOutlineHeart className="h-9 w-9" />
            </div>
            <h3 className="mb-2 text-xl font-bold text-eco-forest">Funds real conservation</h3>
            <p className="leading-relaxed text-gray-600">Part of every booking supports wildlife and habitat projects you can follow in Campaigns.</p>
          </div>
        </div>
      </section>

      {/* Active Campaigns */}
      <section className="w-full bg-[#EAF4DE]">
        <Wave fill="#FFFDF7" flip className="-mt-px" />
        <div className="mx-auto max-w-7xl px-6 pb-16 pt-4 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold text-eco-forest md:text-4xl">Campaigns you can back today</h2>
              <p className="mt-2 text-gray-700">Community-led projects protecting Sri Lanka's wildlife, reefs and forests.</p>
            </div>
            <Link to="/campaigns" className="hidden whitespace-nowrap rounded-full bg-white px-5 py-2.5 font-bold text-eco-forest hover:bg-eco-ocean hover:text-white sm:block">
              View all campaigns
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {activeCampaigns.map(campaign => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </div>
        <Wave fill="#FFFDF7" className="-mb-px" />
      </section>

      {/* Testimonials */}
      <section className="mx-auto w-full max-w-7xl px-6 py-16 lg:px-8">
        <h2 className="mb-10 max-w-2xl text-3xl font-extrabold text-eco-forest md:text-4xl">What travellers say</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {topReviews.map(review => (
            <figure key={review.id} className="rounded-3xl bg-white p-7 shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#EFE6D2]">
              <div className="mb-4 flex text-[#F2A93B]" aria-label={`${review.rating} out of 5 stars`}>
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className={`h-5 w-5 ${i < review.rating ? 'fill-current' : 'text-gray-300'}`} viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <blockquote>
                <h3 className="mb-2 text-lg font-bold text-eco-forest">{review.title}</h3>
                <p className="leading-relaxed text-gray-700">{review.text}</p>
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <img src={review.avatar} alt="" className="h-11 w-11 rounded-full" />
                <div>
                  <div className="font-bold text-eco-forest">{review.userName}</div>
                  <div className="text-sm text-gray-500">Visited {review.destinationName}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA banner: bright, with the sun peeking in from the corner */}
      <section className="relative mx-4 mb-12 overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#CFE8DC] via-[#E4EFD5] to-[#FFE9D2] px-6 py-16 md:mx-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#F6A27C]/80" aria-hidden="true"></div>
        <div className="relative mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold text-eco-forest md:text-5xl">Ready to see the island differently?</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-gray-700">Create a free account to save destinations, book guides and follow the campaigns you support.</p>
          <Link to="/register" className="mt-8 inline-block rounded-full bg-eco-ocean px-9 py-4 text-lg font-bold text-white shadow-lg shadow-eco-ocean/30 hover:bg-eco-forest">
            Create your account
          </Link>
        </div>
      </section>
    </div>
  );
}


