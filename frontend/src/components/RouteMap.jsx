import { useEffect, useRef } from 'react';
import L from 'leaflet';

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;font-weight:800;font-size:12px;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export default function RouteMap({ route }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Default centered on Cuddalore, Tamil Nadu
    mapRef.current = L.map(containerRef.current, {
      center: [11.748, 79.7714],
      zoom: 7,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(mapRef.current);

    layerGroupRef.current = L.layerGroup().addTo(mapRef.current);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !layerGroupRef.current) return;
    layerGroupRef.current.clearLayers();

    if (!route) {
      mapRef.current.setView([11.748, 79.7714], 7);
      return;
    }

    const boundsPoints = [];
    const { pickup, destination, route_coordinates: coords } = route;

    if (coords && coords.length > 1) {
      L.polyline(coords, {
        color: '#0B1F3A',
        weight: 6,
        opacity: 0.85,
      }).addTo(layerGroupRef.current);

      L.polyline(coords, {
        color: '#D4A017',
        weight: 3,
        opacity: 0.95,
        dashArray: '8, 8',
      }).addTo(layerGroupRef.current);

      boundsPoints.push(...coords);
    }

    if (pickup?.lat != null && pickup?.lng != null) {
      L.marker([pickup.lat, pickup.lng], { icon: createPinIcon('#0B1F3A', 'A') })
        .bindPopup(`<strong>Pickup:</strong> ${pickup.name}`)
        .addTo(layerGroupRef.current);
      boundsPoints.push([pickup.lat, pickup.lng]);
    }

    if (destination?.lat != null && destination?.lng != null) {
      L.marker([destination.lat, destination.lng], { icon: createPinIcon('#D4A017', 'B') })
        .bindPopup(`<strong>Destination:</strong> ${destination.name}`)
        .addTo(layerGroupRef.current);
      boundsPoints.push([destination.lat, destination.lng]);
    }

    if (boundsPoints.length > 1) {
      mapRef.current.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36] });
    } else if (boundsPoints.length === 1) {
      mapRef.current.setView(boundsPoints[0], 11);
    }
  }, [route]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100">
      <div ref={containerRef} className="w-full h-[340px] sm:h-[400px]" />
      {!route && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
          <div className="bg-navy-950/85 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg backdrop-blur">
            Enter pickup &amp; destination to display the live driving route
          </div>
        </div>
      )}
    </div>
  );
}
