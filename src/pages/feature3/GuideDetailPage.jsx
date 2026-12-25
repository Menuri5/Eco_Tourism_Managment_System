
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HiStar, HiOutlineMapPin, HiOutlineArrowLeft, HiOutlineShieldCheck, HiOutlineLanguage, HiOutlineBriefcase, HiOutlineCurrencyDollar, HiOutlineCheckBadge } from 'react-icons/hi2';
import { apiRequest } from '../../api/api';
import { useGuides } from '../../context/GlobalDataContext';
import { useCurrency } from '../../context/CurrencyContext';

const mapGuide = (g, fallback = {}) => ({
  id: g.id,
  name: g.name || fallback.name || 'Local Eco Guide',
  avatar: g.avatar_url || fallback.avatar || '',
  specialization: g.specialization || fallback.specialization || 'Eco Tourism',
  location: g.location || fallback.location || 'Sri Lanka',
  rating: Number(g.rating ?? fallback.rating ?? 0),
  reviewCount: Number(g.review_count ?? fallback.reviewCount ?? 0),
  experience: Number(g.experience_years ?? fallback.experience ?? 0),
  languages: Array.isArray(g.languages) ? g.languages : fallback.languages || [],
  bio: g.bio || fallback.bio || 'Passionate about sustainable tourism and sharing local knowledge.',
  certifications: Array.isArray(g.certifications) ? g.certifications : fallback.certifications || [],
  pricePerDay: Number(g.price_per_day ?? fallback.pricePerDay ?? 0),
});

export default function GuideDetailPage() {
  const { formatTourismPrice } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const { guides } = useGuides();

  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadGuide = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await apiRequest(`/guides/${id}`, { auth: false });

        if (!response.data) {
          throw new Error('Guide not found.');
        }

        const fallback = guides.find((item) => Number(item.id) === Number(id)) || {};
        if (!cancelled) setGuide(mapGuide(response.data, fallback));
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load guide details.');
          setGuide(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadGuide();
    return () => { cancelled = true; };
  }, [id, guides]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
        <div className="w-12 h-12 border-4 border-eco-ocean border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-gray-600 font-medium">Loading guide profile...</p>
      </div>
    );
  }

  if (error || !guide) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
        <div className="bg-[#EAF4DE] p-5 rounded-full mb-4">
          <HiOutlineShieldCheck className="text-eco-ocean text-4xl" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Guide not found</h1>
        <p className="text-gray-500 mb-6">{error || 'This guide profile is not available.'}</p>
        <button
          onClick={() => navigate('/guides')}
          className="bg-eco-ocean text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-cyan-800"
        >
          Back to Guides
        </button>
      </div>
    );
  }

  const initials = guide.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="max-w-6xl mx-auto p-5 md:p-8 space-y-7">
      <button
        onClick={() => navigate('/guides')}
        className="inline-flex items-center gap-2 text-eco-ocean font-semibold hover:underline"
      >
        <HiOutlineArrowLeft /> Back to Guides
      </button>

      <section className="bg-white rounded-2xl shadow-md overflow-hidden">
        <div className="h-32 md:h-44 bg-gradient-to-r from-[#DCEFD8] via-[#EAF4DE] to-[#C9E6E0]" />
        <div className="px-6 md:px-10 pb-8">
          <div className="flex flex-col md:flex-row md:items-end gap-5 -mt-16">
            {guide.avatar ? (
              <img
                src={guide.avatar}
                alt={guide.name}
                className="w-32 h-32 rounded-2xl border-4 border-white shadow-md object-cover bg-white"
              />
            ) : (
              <div className="w-32 h-32 rounded-2xl border-4 border-white shadow-md bg-eco-ocean text-white flex items-center justify-center text-3xl font-bold">
                {initials}
              </div>
            )}

            <div className="flex-1 pt-2">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="bg-[#EAF4DE] text-eco-ocean text-xs font-bold px-3 py-1 rounded-full">
                  Certified Eco Guide
                </span>
                <span className="flex items-center gap-1 text-amber-500 text-sm font-semibold">
                  <HiStar /> {guide.rating.toFixed(1)}
                  <span className="text-gray-500 font-normal">({guide.reviewCount} reviews)</span>
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">{guide.name}</h1>
              <p className="text-eco-ocean font-semibold mt-1">{guide.specialization}</p>
              <p className="flex items-center gap-1 text-gray-500 text-sm mt-2">
                <HiOutlineMapPin /> {guide.location}
              </p>
            </div>

            <div className="bg-[#F4F8F1] rounded-xl p-4 min-w-40">
              <p className="text-xs text-gray-500 font-semibold uppercase">Guide fee</p>
              <p className="text-2xl font-bold text-gray-800">
                {formatTourismPrice(guide.pricePerDay)}
              </p>
              <p className="text-xs text-gray-500">per day</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6 md:p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">About the Guide</h2>
          <p className="text-gray-600 leading-7 whitespace-pre-line">{guide.bio}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-7">
            <div className="bg-[#F4F8F1] rounded-xl p-4">
              <HiOutlineBriefcase className="text-eco-ocean text-2xl mb-2" />
              <p className="text-sm text-gray-500">Experience</p>
              <p className="font-bold text-gray-800">{guide.experience} years</p>
            </div>
            <div className="bg-[#F4F8F1] rounded-xl p-4">
              <HiOutlineCurrencyDollar className="text-eco-ocean text-2xl mb-2" />
              <p className="text-sm text-gray-500">Daily rate</p>
              <p className="font-bold text-gray-800">{formatTourismPrice(guide.pricePerDay)} / day</p>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <HiOutlineLanguage className="text-eco-ocean text-xl" /> Languages
            </h2>
            {guide.languages.length ? (
              <div className="flex flex-wrap gap-2">
                {guide.languages.map((language, index) => (
                  <span key={`${language}-${index}`} className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full text-sm">
                    {language}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Language information is not available.</p>
            )}
          </section>

          <section className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <HiOutlineCheckBadge className="text-eco-ocean text-xl" /> Certifications
            </h2>
            {guide.certifications.length ? (
              <ul className="space-y-3">
                {guide.certifications.map((certification, index) => (
                  <li key={`${certification}-${index}`} className="flex items-start gap-2 text-sm text-gray-600">
                    <HiOutlineShieldCheck className="text-eco-ocean text-lg flex-shrink-0" />
                    {certification}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">Certification details are not available.</p>
            )}
          </section>
        </div>
      </div>

      <section className="bg-[#EAF4DE] rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Explore Sri Lanka responsibly</h2>
          <p className="text-sm text-gray-600 mt-1">
            Learn from local knowledge and support sustainable tourism.
          </p>
        </div>
        <Link
          to="/guides"
          className="inline-flex justify-center bg-eco-ocean hover:bg-cyan-800 text-white px-5 py-3 rounded-lg font-semibold"
        >
          Explore More Guides
        </Link>
      </section>
    </div>
  );
}

