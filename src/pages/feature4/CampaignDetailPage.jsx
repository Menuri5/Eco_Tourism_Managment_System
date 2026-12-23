
import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCampaigns } from '../../context/GlobalDataContext';

import {
  HiOutlineMapPin,
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiShieldCheck,
  HiOutlineUserCircle,
} from 'react-icons/hi2';

export default function CampaignDetailPage() {
  // 1. Get campaign data
  const { id } = useParams();
  const { campaigns = [] } = useCampaigns();

  const campaign = campaigns.find(
    (item) => String(item.id) === String(id)
  );

  // 2. Campaign not found
  if (!campaign) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold text-gray-800">
          Campaign not found
        </h2>

        <Link
          to="/campaigns"
          className="text-eco-ocean mt-4 inline-block hover:underline"
        >
          Return to Campaigns
        </Link>
      </div>
    );
  }

  // 3. Campaign information
  const location = campaign.location || 'Sri Lanka';

  const description =
    typeof campaign.description === 'string'
      ? campaign.description
      : 'More information about this conservation project will be available soon.';

  const shortDescription =
    campaign.shortDescription ||
    `${description.slice(0, 150)}${description.length > 150 ? '...' : ''}`;

  // 4. Main campaign image
  const mainImage =
    campaign.image ||
    campaign.image_url ||
    '';

  // 5. Campaign-specific gallery images
  // Read both camelCase and database snake_case fields.
  const gallerySources = [
    campaign.onTheGroundImages,
    campaign.on_the_ground_images,
    campaign.images,
  ];

  const galleryImages = gallerySources
    .filter(Array.isArray)
    .flat()
    .filter(
      (image) =>
        typeof image === 'string' &&
        /^https?:\/\//i.test(image) &&
        !image.includes('picsum.photos') &&
        !image.includes('bing.com/aclick')
    );

  // Remove duplicate URLs
  const uniqueGalleryImages = [...new Set(galleryImages)];

  // Use the campaign's own main image if no gallery is available.
  const displayImages =
    uniqueGalleryImages.length > 0
      ? uniqueGalleryImages
      : mainImage &&
          /^https?:\/\//i.test(mainImage) &&
          !mainImage.includes('bing.com/aclick')
        ? [mainImage]
        : [];

  // 6. Project lead
  const projectLead = campaign.projectLead || {
    name: 'EcoLanka Coordinator',
    role: 'Project Manager',
    bio: 'Dedicated conservationist coordinating efforts across Sri Lanka.',
    email: 'contact@ecolanka.lk',
    phone: '+94 11 234 5678',
  };

  // 7. Project milestones
  const milestones = Array.isArray(campaign.milestones)
    ? campaign.milestones
    : [
        {
          label: 'Funds Raised ($)',
          current: Number(campaign.raised) || 0,
          target: Number(campaign.goal) || 0,
        },
      ];

  return (
    <div className="pb-12 max-w-7xl mx-auto px-4 sm:px-6">

      {/* HERO IMAGE SECTION */}
      <div className="relative w-full h-[450px] rounded-2xl overflow-hidden mt-6 mb-10 shadow-lg bg-gray-200">

        {displayImages.length > 0 ? (
          <img
            src={displayImages[0]}
            alt={campaign.title}
            className="w-full h-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-green-800 to-teal-600" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

        <div className="absolute bottom-0 left-0 w-full p-8 md:p-12">

          <div className="flex items-center gap-3 mb-4">

            <span className="bg-green-600 text-white px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider">
              {campaign.category || 'Conservation'}
            </span>

            <span className="flex items-center text-white/90 text-sm font-medium">
              <HiOutlineMapPin className="mr-1 h-4 w-4" />
              {location}
            </span>

          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 leading-tight">
            {campaign.title}
          </h1>

          <p className="text-white/80 text-base md:text-lg max-w-3xl leading-relaxed">
            {shortDescription}
          </p>

        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">

        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-10">

          {/* ABOUT PROJECT */}
          <section>
            <h2 className="text-2xl font-bold text-green-900 mb-5">
              About the Project
            </h2>

            <div className="text-gray-700 leading-relaxed space-y-4">
              {description.split('\n').map((paragraph, index) =>
                paragraph.trim() ? (
                  <p key={index}>{paragraph}</p>
                ) : null
              )}
            </div>
          </section>

          {/* ON THE GROUND GALLERY */}
          {displayImages.length > 0 && (
            <section>

              <h2 className="text-xl font-bold text-gray-800 mb-5">
                On the Ground
              </h2>

              <div className="grid grid-cols-2 gap-4">

                {displayImages.slice(0, 3).map((image, index) => (
                  <img
                    key={`${image}-${index}`}
                    src={image}
                    alt={`${campaign.title} project photo ${index + 1}`}
                    loading="lazy"
                    className={`w-full object-cover rounded-xl shadow-sm ${
                      index === 2
                        ? 'h-64 md:h-80 col-span-2'
                        : 'h-48 md:h-64'
                    }`}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                ))}

              </div>

            </section>
          )}

        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6">

          {/* PROJECT MILESTONES */}
          <div className="bg-[#f7f5f0] p-7 rounded-2xl border border-gray-100">

            <h3 className="text-xl font-bold text-green-900 mb-6">
              Project Milestones
            </h3>

            <div className="space-y-6">

              {milestones.map((milestone, index) => {

                const current = Number(milestone.current) || 0;
                const target = Number(milestone.target) || 0;

                const percentage =
                  target > 0
                    ? Math.min(
                        100,
                        Math.max(0, (current / target) * 100)
                      )
                    : 0;

                return (
                  <div key={index}>

                    <div className="flex justify-between items-end mb-2 gap-3">

                      <span className="text-sm font-medium text-gray-600 w-1/2">
                        {milestone.label || 'Project Progress'}
                      </span>

                      <span className="text-lg font-bold text-green-900 text-right">
                        {current.toLocaleString()} / {target.toLocaleString()}
                      </span>

                    </div>

                    <div className="w-full bg-gray-200 rounded-full h-1.5">
                      <div
                        className="bg-green-800 h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                  </div>
                );
              })}

            </div>

            {/* CONSERVATION INFORMATION */}
            <div className="mt-8 pt-6 border-t border-gray-200 flex items-start gap-3">

              <div className="bg-teal-100 p-2 rounded-full flex-shrink-0 mt-1">
                <HiShieldCheck className="h-5 w-5 text-teal-600" />
              </div>

              <div>
                <h4 className="text-sm font-bold text-gray-800">
                  Endemic Species Monitored
                </h4>

                <p className="text-xs text-gray-500 mt-1">
                  Tracking 12 key species indicative of habitat recovery.
                </p>
              </div>

            </div>

          </div>

          {/* CAMPAIGN REQUEST ACTIONS */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-xl font-bold text-green-900 mb-2">
              Get Involved
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Support this campaign by volunteering or submitting a donation request.
            </p>

            <div className="flex flex-col gap-3">
              <Link
                to="/volunteer-registration"
                className="flex items-center justify-center w-full bg-[#164b35] hover:bg-green-800 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                Volunteer Registration
              </Link>

              <Link
                to="/donation-request"
                className="flex items-center justify-center w-full border border-green-700 text-green-800 hover:bg-green-50 font-semibold py-3 rounded-xl transition-colors"
              >
                Donation Request
              </Link>

              <Link
                to="/my-requests"
                className="text-center text-sm text-eco-ocean hover:underline font-medium py-2"
              >
                View My Requests
              </Link>
            </div>

            <p className="text-xs text-gray-400 mt-3">
              Donation requests are pledges only. No payment is processed.
            </p>
          </div>

          {/* PROJECT LEAD */}
          <div className="bg-[#f7f5f0] p-7 rounded-2xl border border-gray-100 text-center">

            <h3 className="text-xl font-bold text-green-900 mb-6 text-left">
              Project Lead
            </h3>

            {projectLead.avatar ? (
              <img
                src={projectLead.avatar}
                alt={projectLead.name || 'Project Lead'}
                className="w-20 h-20 rounded-full object-cover mx-auto mb-4 border-2 border-white shadow-sm"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <HiOutlineUserCircle className="w-20 h-20 text-green-700 mx-auto mb-4" />
            )}

            <h4 className="text-lg font-bold text-gray-900">
              {projectLead.name || 'EcoLanka Coordinator'}
            </h4>

            <p className="text-xs font-bold text-green-700 uppercase tracking-wide mt-1 mb-3">
              {projectLead.role || 'Project Manager'}
            </p>

            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              {projectLead.bio || 'Working towards a sustainable environment in Sri Lanka.'}
            </p>

            <div className="flex flex-col gap-3">

              {projectLead.email && (
                <a
                  href={`mailto:${projectLead.email}`}
                  className="flex items-center justify-center gap-2 w-full bg-[#0a2e0a] hover:bg-green-900 text-white font-medium py-3 rounded-lg transition-colors text-sm"
                >
                  <HiOutlineEnvelope className="h-5 w-5" />
                  {projectLead.email}
                </a>
              )}

              {projectLead.phone && (
                <a
                  href={`tel:${String(projectLead.phone).replace(/\s/g, '')}`}
                  className="flex items-center justify-center gap-2 w-full border border-[#0a2e0a] text-[#0a2e0a] hover:bg-green-50 font-medium py-3 rounded-lg transition-colors text-sm"
                >
                  <HiOutlinePhone className="h-5 w-5" />
                  {projectLead.phone}
                </a>
              )}

            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

