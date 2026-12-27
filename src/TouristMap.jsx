
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useDestinations } from './context/GlobalDataContext';

export default function TouristMap() {
  const mapRef = useRef(null);
  const { destinations } = useDestinations();

  useEffect(() => {
    if (!mapRef.current) return;

    const map = L.map(mapRef.current).setView(
      [7.8731, 80.7718],
      7
    );

    L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors'
      }
    ).addTo(map);

    // Custom red tourist pointer
    const redIcon = L.divIcon({
      className: '',
      html: `
        <svg width="32" height="42" viewBox="0 0 32 42"
          xmlns="http://www.w3.org/2000/svg">
          <path d="M16 1 C7 1 1 8 1 16
            C1 27 16 41 16 41
            C16 41 31 27 31 16
            C31 8 25 1 16 1Z"
            fill="#e53935" stroke="white" stroke-width="2"/>
          <circle cx="16" cy="16" r="5" fill="white"/>
        </svg>
      `,
      iconSize: [32, 42],
      iconAnchor: [16, 42],
      popupAnchor: [0, -40]
    });

    (destinations || []).forEach((place) => {
      const lat = Number(place.coordinates?.lat);
      const lng = Number(place.coordinates?.lng);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180 ||
        (lat === 0 && lng === 0)
      ) {
        return;
      }

      const popup = document.createElement('div');

      const title = document.createElement('b');
      title.textContent = place.name || 'Tourist destination';

      const location = document.createElement('p');
      location.textContent = place.location || '';

      const description = document.createElement('p');
      description.textContent =
        place.description || 'No description available';

      popup.append(title, location, description);

      L.marker([lat, lng], { icon: redIcon })
        .addTo(map)
        .bindPopup(popup);
    });

    return () => map.remove();
  }, [destinations]);

  return (
    <div
      ref={mapRef}
      style={{
        height: '500px',
        width: '100%',
        borderRadius: '12px'
      }}
    />
  );
}
