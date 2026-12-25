/**
 * Destination Card component
 * Shows one destination as a card: photo, rating, price, name, place and category.
 */
import React from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { Link } from 'react-router-dom';
import { HiStar } from 'react-icons/hi2'; // star icon, used for the rating badge

export default function DestinationCard({ destination }) {
  const { formatTourismPrice } = useCurrency();
  if (!destination) return null;

  return (
    <Link
      to={`/destinations/${destination.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#EFE6D2] transition hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(28,61,31,0.16)]"
    >
      {/* ---- Photo ---- */}
      <div className="relative h-52 shrink-0 overflow-hidden bg-[#EAF4DE]">
        <img
          src={destination.image}
          alt={destination.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#14260F]/45 to-transparent"></div>

        {/* Rating, top-right */}
        <div className="absolute right-3 top-3 flex items-center rounded-full bg-white/95 px-2.5 py-1 text-sm font-bold text-eco-forest shadow">
          <HiStar className="mr-1 text-[#F2A93B]" /> {destination.rating}
        </div>

        {/* Price, bottom-left ($0 means free entry) */}
        <div className="absolute bottom-3 left-3 rounded-full bg-[#F6A27C] px-3 py-1 text-sm font-extrabold text-[#5A2410] shadow">
          {formatTourismPrice(destination.price)}
        </div>
      </div>

      {/* ---- Text ---- */}
      <div className="flex flex-grow flex-col p-5">
        <h2 className="line-clamp-1 text-lg font-extrabold text-eco-forest">{destination.name}</h2>
        <p className="mb-3 mt-1 line-clamp-1 text-sm text-gray-500">{destination.location}</p>
        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-gray-600">{destination.description}</p>
        {/* mt-auto keeps the category tag at the bottom so cards in a row line up */}
        <div className="mt-auto">
          <span className="inline-block rounded-full bg-[#EAF4DE] px-3 py-1 text-xs font-bold text-eco-forest">
            {destination.category}
          </span>
        </div>
      </div>
    </Link>
  );
}

