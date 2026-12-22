/**
 * CategoriesPage - Browse destinations by categories.
 */
import PageHeader from '../../components/PageHeader';
import React from 'react';
import { Link } from 'react-router-dom';
import { useCategories } from '../../context/GlobalDataContext';
// Icon library import (HeroIcons can be used for UI enhancement)
import * as HeroIcons from 'react-icons/hi2';

export default function CategoriesPage() {
  // Retrieve the categories list from global state
  const { categories } = useCategories();
  return (
    <>
    <PageHeader title="Explore by category" subtitle="From dense rainforest to quiet beaches and ancient cities, find the kind of trip you want and see every place that fits." />
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Categories Grid: Responsive grid layout*/}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map(category => (
          <Link key={category.id} to={`/destinations?category=${category.slug || category.id}`} className="group relative block h-64 overflow-hidden rounded-[2rem_0.75rem_2rem_0.75rem] shadow-[0_8px_30px_rgba(28,61,31,0.12)] transition hover:-translate-y-1">
            {/* Category Background Image with smooth zoom effect on hover */}
            <img src={category.image} alt={category.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            {/* Dark Gradient Overlay for text contrast and readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#14260F]/85 via-[#1C3D1F]/20 to-transparent"></div>
            {/* Card Content: Category details placed at the bottom */}
            <div className="absolute inset-0 p-6 flex flex-col justify-end">
              <h2 className="text-2xl font-bold text-white mb-2">{category.name}</h2>
              <p className="text-white/90 text-sm mb-3 line-clamp-2">{category.description}</p>
              {/* Destination counter with an animated directional arrow */}
              <div className="flex items-center text-white/80 text-sm font-medium">
                <span>{category.count} Destinations</span>
                <svg className="w-4 h-4 ml-2 group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
    </>
  );
}