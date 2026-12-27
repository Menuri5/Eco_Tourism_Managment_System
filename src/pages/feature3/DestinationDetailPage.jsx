
/**
 * DestinationDetailPage - Comprehensive destination details.
 * Destination information is fetched directly from the EcoLanka API.
 * Reviews and favourites are also connected to the API.
 */
import React, { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDestinations, useGuides } from '../../context/GlobalDataContext';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { apiRequest } from '../../api/api';
import { placeholders } from '../../assets/placeholder';
import {
  HiOutlineMapPin,
  HiStar,
  HiOutlineCheckCircle,
  HiOutlineShieldCheck,
  HiOutlineGlobeAlt,
  HiCheckCircle,
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineUser,
  HiHeart,
  HiOutlineHeart
} from 'react-icons/hi2';

// Database destination row -> frontend destination format
const mapApiDestination = (d) => {
  const fallbackImage = placeholders.destinations[
    Math.abs(Number(d.id) - 1) % placeholders.destinations.length
  ];

  const image = d.image_url || fallbackImage;
  const extraImages = Array.isArray(d.images) ? d.images : [];

  return {
    id: d.id,
    name: d.name || '',
    category: d.categories?.name || '',
    categoryId: d.category_id,
    location: d.location || '',
    coordinates: {
      lat: Number(d.lat) || 0,
      lng: Number(d.lng) || 0,
    },
    rating: Number(d.rating) || 0,
    reviewCount: Number(d.review_count) || 0,
    price: Number(d.price) || 0,
    image,
    images: [...new Set([image, ...extraImages].filter(Boolean))],
    description: d.description || '',
    highlights: Array.isArray(d.highlights) ? d.highlights : [],
    isFeatured: Boolean(d.is_featured),
    activities: Array.isArray(d.activities) ? d.activities : [],
    environmentalData: d.environmental_data || {},
  };
};

// API review row -> frontend review format
const mapReview = (r) => ({
  id: r.id,
  userName: r.user_name || 'EcoLanka User',
  avatar: r.avatar,
  rating: Number(r.rating) || 0,
  title: r.title || '',
  text: r.text || '',
  date: r.review_date,
});

export default function DestinationDetailPage() {
  const { formatTourismPrice } = useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();

  const { isAuthenticated } = useAuth();
  const { destinations } = useDestinations();
  const { guides } = useGuides();

  // Destination API state
  const [destination, setDestination] = useState(null);
  const [destinationLoading, setDestinationLoading] = useState(true);
  const [destinationError, setDestinationError] = useState('');

  const dest = destination;

  // Review state
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [newReview, setNewReview] = useState({
    rating: 5,
    text: '',
    title: '',
  });
  const [reviewMessage, setReviewMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Favourite state
  const [isFavourite, setIsFavourite] = useState(false);

  // Fetch destination details directly from API
  useEffect(() => {
    let cancelled = false;

    const loadDestination = async () => {
      setDestinationLoading(true);
      setDestinationError('');
      setDestination(null);

      try {
        const response = await apiRequest(`/destinations/${id}`, {
          auth: false,
        });

        if (!cancelled) {
          setDestination(mapApiDestination(response.data));
        }
      } catch (error) {
        if (!cancelled) {
          setDestinationError(
            error.status === 404
              ? 'Destination not found.'
              : error.message || 'Unable to load destination details.'
          );
        }
      } finally {
        if (!cancelled) {
          setDestinationLoading(false);
        }
      }
    };

    loadDestination();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Fetch approved destination reviews
  useEffect(() => {
    let cancelled = false;

    const loadReviews = async () => {
      setReviewsLoading(true);

      try {
        const response = await apiRequest(
          `/destinations/${id}/reviews?limit=50`,
          { auth: false }
        );

        if (!cancelled) {
          setReviews((response.data || []).map(mapReview));
        }
      } catch {
        if (!cancelled) {
          setReviews([]);
        }
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Check whether the destination is saved as a favourite
  useEffect(() => {
    let cancelled = false;

    if (!isAuthenticated) {
      setIsFavourite(false);
      return undefined;
    }

    const loadFavourite = async () => {
      try {
        const response = await apiRequest('/favourites');

        if (!cancelled) {
          setIsFavourite(
            (response.data || []).some(
              (f) => Number(f.destination_id) === Number(id)
            )
          );
        }
      } catch {
        if (!cancelled) {
          setIsFavourite(false);
        }
      }
    };

    loadFavourite();

    return () => {
      cancelled = true;
    };
  }, [id, isAuthenticated]);

  // Find guides related to this destination
  const relatedGuides = useMemo(() => {
    if (!dest) return [];

    const destNameWords = dest.name.toLowerCase().split(' ');
    const destLocationWords = dest.location.toLowerCase().split(/[,\s]+/);

    const matched = guides.filter((guide) => {
      const guideLocation = (guide.location || '').toLowerCase();

      return (
        destNameWords.some(
          (word) => word.length > 3 && guideLocation.includes(word)
        ) ||
        destLocationWords.some(
          (word) => word.length > 3 && guideLocation.includes(word)
        )
      );
    });

    return matched.length > 0
      ? matched.slice(0, 3)
      : [...guides]
          .sort((a, b) => b.rating - a.rating)
          .slice(0, 3);
  }, [dest, guides]);

  // Loading screen
  if (destinationLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-eco-ocean border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">
            Loading destination details...
          </p>
        </div>
      </div>
    );
  }

  // Error and not-found screen
  if (destinationError || !dest) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-12 text-center">
        <h2 className="text-2xl font-bold text-gray-800">
          {destinationError || 'Destination not found'}
        </h2>

        <p className="text-gray-500 mt-2">
          Please check the destination or try again.
        </p>

        <Link
          to="/destinations"
          className="text-eco-ocean mt-5 inline-block font-medium hover:underline"
        >
          Return to Destinations
        </Link>
      </div>
    );
  }

  const avgRating = Number(dest.rating || 0).toFixed(1);

  // Find similar destinations from the global destination list
  const relatedDestinations = destinations
    .filter(
      (d) =>
        d.categoryId === dest.categoryId &&
        Number(d.id) !== Number(dest.id)
    )
    .slice(0, 3);

  // Add or remove destination from favourites
  const toggleFavourite = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const next = !isFavourite;
    setIsFavourite(next);

    try {
      await apiRequest(`/favourites/${dest.id}`, {
        method: next ? 'POST' : 'DELETE',
      });
    } catch {
      setIsFavourite(!next);
    }
  };

  // Submit a destination review
  const handleSubmitReview = async (event) => {
    event.preventDefault();

    if (!newReview.text.trim() || !newReview.title.trim()) return;

    setSubmitting(true);
    setReviewMessage(null);

    try {
      const response = await apiRequest(
        `/destinations/${dest.id}/reviews`,
        {
          method: 'POST',
          body: {
            rating: newReview.rating,
            title: newReview.title.trim(),
            text: newReview.text.trim(),
          },
        }
      );

      setNewReview({
        rating: 5,
        text: '',
        title: '',
      });

      setReviewMessage({
        type: 'success',
        text:
          response.message ||
          'Thank you! Your review will appear after moderation.',
      });
    } catch (error) {
      setReviewMessage({
        type: 'error',
        text: error.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Google Maps URL
  const hasCoordinates =
    dest.coordinates &&
    (dest.coordinates.lat !== 0 || dest.coordinates.lng !== 0);

  const mapSrc = hasCoordinates
    ? `https://www.google.com/maps?q=${dest.coordinates.lat},${dest.coordinates.lng}&z=14&output=embed`
    : null;

  return (
    <div className="pb-12">

      {/* Hero section */}
      {dest.images && dest.images.length >= 3 ? (
        <div className="max-w-7xl mx-auto px-6 mt-6 mb-8">

          <div className="text-gray-500 text-sm mb-4">
            <Link to="/dashboard" className="hover:text-eco-ocean">
              Home
            </Link>
            {' > '}
            <Link to="/destinations" className="hover:text-eco-ocean">
              Destinations
            </Link>
            {' > '}
            <span className="text-gray-800">{dest.name}</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-2">
                {dest.name}
              </h1>

              <div className="flex items-center text-gray-600 text-lg">
                <HiOutlineMapPin className="mr-2 text-eco-ocean" />
                {dest.location}
              </div>
            </div>

            <div className="bg-gray-50 px-4 py-2 rounded-lg inline-flex items-center border border-gray-200">
              <HiStar className="text-amber-400 mr-2 text-xl" />
              <span className="text-gray-800 font-bold text-xl">
                {avgRating}
              </span>
              <span className="text-gray-500 text-sm ml-2">
                ({dest.reviewCount} reviews)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 h-[40vh] md:h-[60vh] rounded-2xl overflow-hidden shadow-sm">
            <div className="md:col-span-2 relative h-full">
              <img
                src={dest.images[0] || dest.image}
                alt={dest.name}
                className="w-full h-full object-cover hover:brightness-95 transition duration-300"
              />
            </div>

            <div className="hidden md:grid grid-rows-2 gap-2 h-full">
              <div className="relative h-full">
                <img
                  src={dest.images[1] || dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover hover:brightness-95 transition duration-300"
                />
              </div>

              <div className="relative h-full">
                <img
                  src={dest.images[2] || dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover hover:brightness-95 transition duration-300"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative h-[60vh] w-full">
          <img
            src={dest.image}
            alt={dest.name}
            className="w-full h-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

          <div className="absolute bottom-0 left-0 w-full p-8 max-w-7xl mx-auto">
            <div className="text-white/80 text-sm mb-4">
              <Link to="/dashboard" className="hover:text-white">
                Home
              </Link>
              {' > '}
              <Link to="/destinations" className="hover:text-white">
                Destinations
              </Link>
              {' > '}
              <span className="text-white">{dest.name}</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
                  {dest.name}
                </h1>

                <div className="flex items-center text-white/90 text-lg">
                  <HiOutlineMapPin className="mr-2" />
                  {dest.location}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-lg inline-flex items-center border border-white/20">
                <HiStar className="text-amber-400 mr-2 text-xl" />
                <span className="text-white font-bold text-xl">
                  {avgRating}
                </span>
                <span className="text-white/80 text-sm ml-2">
                  ({dest.reviewCount} reviews)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main content and sidebar */}
      <div className="max-w-7xl mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Main details */}
        <div className="lg:col-span-2 space-y-8">

          {/* About */}
          <section className="bg-white p-6 rounded-xl shadow-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              About
            </h2>
            <p className="text-gray-600 leading-relaxed">
              {dest.description}
            </p>
          </section>

          {/* Highlights */}
          <section className="bg-white p-6 rounded-xl shadow-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Highlights
            </h2>

            {dest.highlights.length > 0 ? (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dest.highlights.map((highlight, index) => (
                  <li key={index} className="flex items-start">
                    <HiOutlineCheckCircle className="text-eco-forest mt-1 mr-3 flex-shrink-0 text-lg" />
                    <span className="text-gray-700">{highlight}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500">No highlights available yet.</p>
            )}
          </section>

          {/* Activities */}
          <section className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                Activities
              </h2>

              <Link
                to={`/destinations/${dest.id}/activities`}
                className="text-eco-ocean text-sm font-medium hover:underline"
              >
                View All
              </Link>
            </div>

            {dest.activities.length > 0 ? (
              <div className="space-y-4">
                {dest.activities.slice(0, 3).map((activity, index) => (
                  <div
                    key={activity.id || index}
                    className="border border-gray-100 p-4 rounded-lg flex justify-between items-center bg-gray-50 hover:bg-cyan-50 transition-colors"
                  >
                    <div>
                      <h3 className="font-bold text-gray-800">
                        {activity.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {activity.duration} • {activity.difficulty}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-eco-ocean">
                        {formatTourismPrice(activity.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">
                No activities available for this destination yet.
              </p>
            )}
          </section>

          {/* Google Maps */}
          {mapSrc && (
            <section className="bg-white p-6 rounded-xl shadow-md">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Location
              </h2>

              <div className="rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                <iframe
                  title={`Map of ${dest.name}`}
                  src={mapSrc}
                  width="100%"
                  height="350"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full"
                />
              </div>

              <p className="text-sm text-gray-500 mt-3 flex items-center">
                <HiOutlineMapPin className="mr-1 text-eco-ocean" />
                {dest.location}
              </p>
            </section>
          )}

          {/* Reviews */}
          <section className="bg-white p-6 rounded-xl shadow-md">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Reviews ({reviews.length})
            </h2>

            {/* Review form */}
            <div className="bg-gray-50 rounded-xl p-5 mb-8 border border-gray-100">
              <h3 className="font-medium text-gray-800 mb-3">
                Write a Review
              </h3>

              {reviewMessage && (
                <div
                  className={`px-4 py-2.5 rounded-lg mb-3 text-sm flex items-center border ${
                    reviewMessage.type === 'success'
                      ? 'bg-green-50 border-green-200 text-green-700'
                      : 'bg-red-50 border-red-200 text-red-600'
                  }`}
                >
                  {reviewMessage.type === 'success' && (
                    <HiCheckCircle className="h-5 w-5 mr-2" />
                  )}
                  {reviewMessage.text}
                </div>
              )}

              {!isAuthenticated && (
                <p className="text-sm text-gray-600 mb-3">
                  Please{' '}
                  <Link
                    to="/login"
                    className="text-eco-ocean font-medium hover:underline"
                  >
                    log in
                  </Link>{' '}
                  to write a review.
                </p>
              )}

              <form onSubmit={handleSubmitReview}>
                <div className="flex items-center gap-1 mb-3">
                  <span className="text-sm text-gray-600 mr-2">
                    Rating:
                  </span>

                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setNewReview((prev) => ({
                          ...prev,
                          rating: star,
                        }))
                      }
                      className="focus:outline-none"
                    >
                      <HiStar
                        className={`h-6 w-6 transition-colors ${
                          star <= newReview.rating
                            ? 'text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}

                  <span className="text-sm text-gray-500 ml-2">
                    {newReview.rating}/5
                  </span>
                </div>

                <input
                  type="text"
                  value={newReview.title}
                  onChange={(event) =>
                    setNewReview((prev) => ({
                      ...prev,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Review Title"
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-eco-ocean focus:border-eco-ocean"
                />

                <textarea
                  value={newReview.text}
                  onChange={(event) =>
                    setNewReview((prev) => ({
                      ...prev,
                      text: event.target.value,
                    }))
                  }
                  placeholder="Share your experience..."
                  rows={3}
                  required
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-eco-ocean focus:border-eco-ocean resize-none"
                />

                <button
                  type="submit"
                  disabled={submitting || !isAuthenticated}
                  className="mt-3 disabled:opacity-60 bg-eco-ocean hover:bg-cyan-800 text-white text-sm font-medium rounded-lg px-6 py-2.5 transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>

            {/* Review list */}
            <div className="space-y-6">
              {reviewsLoading ? (
                <p className="text-gray-500 text-center">
                  Loading reviews...
                </p>
              ) : reviews.length > 0 ? (
                reviews.map((review) => (
                  <div
                    key={review.id}
                    className="border-b border-gray-100 last:border-0 pb-6 last:pb-0"
                  >
                    <div className="flex justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <img
                          src={review.avatar || 'https://via.placeholder.com/40'}
                          alt={review.userName}
                          className="w-10 h-10 rounded-full object-cover"
                        />

                        <div>
                          <p className="font-medium text-gray-800">
                            {review.userName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {review.date}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <HiStar
                            key={star}
                            className={`h-4 w-4 ${
                              star <= review.rating
                                ? 'text-amber-400'
                                : 'text-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {review.title && (
                      <h4 className="font-bold text-gray-800 mt-2">
                        {review.title}
                      </h4>
                    )}

                    <p className="text-gray-600 text-sm mt-1">
                      {review.text}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center">
                  No reviews yet. Be the first to review!
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar widgets */}
        <div className="space-y-6">

          {/* Price and contact */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 sticky top-4">
            <p className="text-gray-500 text-sm mb-1">
              Starting from
            </p>

            <div className="text-3xl font-bold text-gray-800 mb-5">
              {formatTourismPrice(dest.price)}
              <span className="text-base font-normal text-gray-500">
                {' '}/ person
              </span>
            </div>

            <hr className="border-gray-100 my-5" />

            <button
              type="button"
              onClick={toggleFavourite}
              className={`w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 mb-5 text-sm font-medium border transition-colors ${
                isFavourite
                  ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
                  : 'bg-white border-gray-300 text-gray-700 hover:border-eco-ocean hover:text-eco-ocean'
              }`}
            >
              {isFavourite ? (
                <HiHeart className="h-5 w-5" />
              ) : (
                <HiOutlineHeart className="h-5 w-5" />
              )}

              {isFavourite
                ? 'Saved to favourites'
                : 'Save to favourites'}
            </button>

            <h3 className="font-bold text-gray-800 mb-4">
              Location Contact
            </h3>

            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="bg-cyan-50 p-2.5 rounded-full text-eco-ocean flex-shrink-0">
                  <HiOutlineUser className="h-5 w-5" />
                </div>

                <div>
                  <p className="font-semibold text-gray-800 text-sm">
                    Dinesh Rathnayake
                  </p>
                  <p className="text-xs text-gray-500">
                    Site Manager / Head Guide
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="bg-cyan-50 p-2.5 rounded-full text-eco-ocean flex-shrink-0">
                  <HiOutlinePhone className="h-5 w-5" />
                </div>

                <a
                  href="tel:+94771234567"
                  className="text-sm font-medium text-gray-700 hover:text-eco-ocean transition-colors"
                >
                  +94 77 123 4567
                </a>
              </div>

              <div className="flex items-center space-x-3">
                <div className="bg-cyan-50 p-2.5 rounded-full text-eco-ocean flex-shrink-0">
                  <HiOutlineEnvelope className="h-5 w-5" />
                </div>

                <a
                  href="mailto:inquiries@ecolanka.lk"
                  className="text-sm font-medium text-gray-700 hover:text-eco-ocean transition-colors truncate"
                >
                  inquiries@ecolanka.lk
                </a>
              </div>
            </div>
          </div>

          {/* Environmental impact */}
          <div className="bg-white p-6 rounded-xl shadow-md border-t-4 border-eco-forest">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center">
              <HiOutlineGlobeAlt className="mr-2 text-eco-forest" />
              Eco Impact
            </h3>

            {dest.environmentalData &&
              Object.keys(dest.environmentalData).length > 0 ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        Air Quality Index
                      </span>

                      <span className="font-medium text-eco-forest">
                        {dest.environmentalData.airQuality ?? 'N/A'} (Good)
                      </span>
                    </div>

                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-eco-forest h-2 rounded-full"
                        style={{ width: '80%' }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">
                        Biodiversity Score
                      </span>

                      <span className="font-medium text-gray-800">
                        {dest.environmentalData.biodiversityIndex ?? 'N/A'}/10
                      </span>
                    </div>

                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-cyan-500 h-2 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              Number(
                                dest.environmentalData.biodiversityIndex
                              ) * 10 || 0
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100">
                    <p className="text-sm text-gray-600 flex items-center">
                      <HiOutlineShieldCheck className="mr-2 text-eco-ocean" />
                      {dest.environmentalData.conservationStatus ||
                        'Conservation information unavailable'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Environmental information is not available yet.
                </p>
              )}
          </div>

          {/* Local guides */}
          <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="font-bold text-gray-800 mb-4">
              Local Guides Available
            </h3>

            <div className="space-y-4">
              {relatedGuides.length > 0 ? (
                relatedGuides.map((guide) => (
                  <div
                    key={guide.id}
                    className="flex items-center space-x-3"
                  >
                    <img
                      src={guide.avatar}
                      alt={guide.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />

                    <div>
                      <h4 className="font-medium text-gray-800 text-sm">
                        {guide.name}
                      </h4>
                      <p className="text-xs text-gray-500">
                        {guide.specialization}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">
                  No local guides available.
                </p>
              )}
            </div>

            <Link
              to="/guides"
              className="block text-center text-eco-ocean text-sm font-medium mt-4 hover:underline"
            >
              See all guides
            </Link>
          </div>
        </div>
      </div>

      {/* Similar destinations */}
      <div className="max-w-7xl mx-auto px-6 mt-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          Similar Destinations
        </h2>

        {relatedDestinations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedDestinations.map((related) => (
              <Link
                key={related.id}
                to={`/destinations/${related.id}`}
                className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition"
              >
                <img
                  src={related.image}
                  alt={related.name}
                  className="w-full h-40 object-cover"
                />

                <div className="p-4">
                  <h3 className="font-bold text-gray-800">
                    {related.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {related.location}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">
            No similar destinations available.
          </p>
        )}
      </div>
    </div>
  );
}

