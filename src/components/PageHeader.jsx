/**
 * PageHeader: the soft cream-to-mint banner at the top of the public list pages
 * (Destinations, Categories, Guides). It ends in the same wave used on the home page.
 */
import React from 'react';

export default function PageHeader({ title, subtitle, children }) {
  return (
    <header className="relative overflow-hidden bg-gradient-to-b from-[#FFF3DF] via-[#FFFAF0] to-[#EAF4DE]">
      {/* the coral sun from the logo, peeking in from the corner */}
      <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-[#F6A27C]/70 md:h-72 md:w-72" aria-hidden="true"></div>
      <div className="relative mx-auto max-w-7xl px-6 pb-14 pt-10 lg:px-8 lg:pb-16 lg:pt-14">
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-eco-forest md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-gray-700">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true" className="absolute bottom-[-1px] left-0 block h-[28px] w-full md:h-[48px]">
        <path d="M0 40 C240 90 480 0 720 40 C960 80 1200 10 1440 40 V80 H0 Z" fill="#FFFDF7" />
      </svg>
    </header>
  );
}