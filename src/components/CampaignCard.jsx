/**
 * Campaign Card component
 */
import React from 'react';
import { Link } from 'react-router-dom'; // simple clickable link (no active-state needed, unlike NavLink)
import { HiUsers, HiClock } from 'react-icons/hi2'; // icons: people icon, clock icon

// This component receives one "campaign" object as a prop
export default function CampaignCard({ campaign }) {
  
  // Safety check: if no campaign data is passed, render nothing instead of crashing
  if (!campaign) return null;

  // Calculate donation progress as a percentage (e.g. raised=500, goal=1000 -> 50%)
  // Math.min(100, ...) makes sure it never goes above 100% even if raised > goal
  const progress = Math.min(100, Math.round((campaign.raised / campaign.goal) * 100));

  return (
    // Outer card: white box, rounded corners, shadow that grows on hover
    <div className="flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_8px_30px_rgba(28,61,31,0.08)] ring-1 ring-[#EFE6D2] transition hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(28,61,31,0.16)]">
      
      {/* ---- Image section ---- */}
      <div className="relative h-48 w-full bg-[#EAF4DE]">
        <img 
          src={campaign.image || "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?q=80&w=600&auto=format&fit=crop"} 
          // if campaign has no image, fallback to a default Unsplash photo
          alt={campaign.title} 
          className="w-full h-full object-cover"
        />
        
        {/* If campaign is NOT active anymore, show a "Completed" badge top-right */}
        {!campaign.isActive && (
          <div className="absolute top-4 right-4 bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full z-10 shadow-sm">
            Completed
          </div>
        )}
        
        {/* Category badge, top-left (e.g. "Wildlife", "Beach Cleaning") */}
        <div className="absolute top-4 left-4">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-eco-forest shadow">
            {campaign.category || 'Conservation'} {/* fallback text if no category */}
          </span>
        </div>
      </div>
      
      {/* ---- Text/content section ---- */}
      <div className="p-5 flex-1 flex flex-col">
        <p className="text-xs text-gray-500 mb-1">Organized by {campaign.organizer}</p>
        
        {/* Title, max 2 lines (line-clamp-2), full title shown on hover via "title" attribute */}
        <h3 className="mb-3 line-clamp-2 text-lg font-extrabold text-eco-forest" title={campaign.title}>
          {campaign.title}
        </h3>
        
        {/* mt-auto pushes this bottom block down, so it sticks to bottom of card 
            (useful when titles have different lengths but cards should still line up) */}
        <div className="mt-auto">
          
          {/* Raised vs Goal amounts */}
          <div className="flex justify-between text-sm mb-1">
            <span className="font-semibold text-gray-800">LKR ${campaign.raised.toLocaleString()} raised</span>
            <span className="text-gray-500">of LKR ${campaign.goal.toLocaleString()}</span>
          </div>
          
          {/* Progress bar: gray background track + colored fill based on % */}
          <div className="mb-4 h-2.5 w-full rounded-full bg-[#EAF4DE]">
            <div className="h-2.5 rounded-full bg-gradient-to-r from-[#7A9C3E] to-[#F6A27C]" style={{ width: `${progress}%` }}></div>
          </div>
          
          {/* Donor count + days left (only show "days left" if campaign is still active) */}
          <div className="flex justify-between items-center text-sm text-gray-500 mb-4">
            <div className="flex items-center">
              <HiUsers className="h-4 w-4 mr-1" />
              <span>{campaign.donors} Donors</span>
            </div>
            {campaign.isActive && (
              <div className="flex items-center">
                <HiClock className="h-4 w-4 mr-1" />
                <span>{campaign.daysLeft} days left</span>
              </div>
            )}
          </div>
          
          {/* Button/link at bottom: 
              - if active -> blue "Donate Now" button, clickable/colored
              - if completed -> gray "View Details" button, looks disabled-ish (cursor-default) */}
          <Link 
            to={`/campaigns/${campaign.id}`}
            className={`block w-full rounded-full px-6 py-3 text-center font-bold transition-colors ${
              campaign.isActive 
                ? 'bg-eco-ocean text-white hover:bg-eco-forest' 
                : 'bg-gray-100 text-gray-500 cursor-default'
            }`}
          >
            {campaign.isActive ? 'Donate Now' : 'View Details'}
          </Link>
        </div>
      </div>
    </div>
  );
}
