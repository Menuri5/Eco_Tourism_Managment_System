/**
 * Category Card component
 * A photo tile that opens the destinations list already filtered to this category.
 */
import React from 'react';
import { Link } from 'react-router-dom';

export default function CategoryCard({ category }) {
  if (!category) return null;

  return (
    <Link
      to={`/destinations?category=${category.slug}`}
      className="group relative block aspect-[4/3] overflow-hidden rounded-[2rem_0.75rem_2rem_0.75rem] shadow-[0_8px_30px_rgba(28,61,31,0.12)] transition hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(28,61,31,0.22)]"
    >
      <img
        src={category.image || 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=600&auto=format&fit=crop'}
        alt={category.name}
        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
      />
      {/* Green-tinted fade at the bottom so the white text stays readable */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#14260F]/80 via-[#1C3D1F]/15 to-transparent"></div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
        <div>
          <span className="text-3xl" aria-hidden="true">{category.icon}</span>
          <h3 className="mt-1 text-2xl font-extrabold text-white">{category.name}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-eco-forest">
          {category.count} places
        </span>
      </div>
    </Link>
  );
}