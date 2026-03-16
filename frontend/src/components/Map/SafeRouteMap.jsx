import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Shield, PhoneCall, AlertCircle } from 'lucide-react';

export default function SafeRouteMap() {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const [calculating, setCalculating] = useState(false);
  const [currentLocation, setCurrentLocation] = useState('');
  const [destination, setDestination] = useState('');
  const [safeLocations, setSafeLocations] = useState([]);

  // Initialize map on component mount
  useEffect(() => {
    if (map.current) return; // prevent re-initialization

    // Default center (New York)
    const center = [40.7128, -74.0060];
    
    map.current = L.map(mapContainer.current).setView(center, 13);

    // OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map.current);

    // Add custom icons for safe locations
    const policeIcon = L.divIcon({
      html: '<div class="flex items-center justify-center w-8 h-8 bg-blue-500 text-white rounded-full shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L9 9H3l5.3 3.9-2 6.1L12 16l5.7 4L15.7 13 21 9h-6l-3-7z"/></svg></div>',
      iconSize: [32, 32],
      className: ''
    });

    const hospitalIcon = L.divIcon({
      html: '<div class="flex items-center justify-center w-8 h-8 bg-red-500 text-white rounded-full shadow-lg ring-4 ring-red-500/20"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9h-2.5V7.5h-2v3.5H7.5v2h3.5v3.5h2v-3.5h2.5z"/></svg></div>',
      iconSize: [32, 32],
      className: ''
    });

    const shelterIcon = L.divIcon({
      html: '<div class="flex items-center justify-center w-8 h-8 bg-green-500 text-white rounded-full shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></div>',
      iconSize: [32, 32],
      className: ''
    });

    // Mock safe locations (police, hospitals, shelters)
    const mockLocations = [
      { lat: 40.7489, lng: -73.9680, type: 'police', name: 'NYC Police Dept' },
      { lat: 40.7614, lng: -73.9776, type: 'hospital', name: 'NY-Presbyterian Hospital' },
      { lat: 40.7505, lng: -73.9972, type: 'shelter', name: 'Safe Haven Shelter' },
      { lat: 40.7128, lng: -74.0060, type: 'police', name: 'NYPD Station' }
    ];

    setSafeLocations(mockLocations);

    mockLocations.forEach(location => {
      let icon;
      if (location.type === 'police') icon = policeIcon;
      else if (location.type === 'hospital') icon = hospitalIcon;
      else icon = shelterIcon;

      L.marker([location.lat, location.lng], { icon })
        .bindPopup(`<strong>${location.name}</strong>`)
        .addTo(map.current);
    });

  }, []);

  const mockCalculateRoute = () => {
    setCalculating(true);
    setTimeout(() => {
      setCalculating(false);
    }, 1500);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in">
      {/* Leaflet Map */}
      <div ref={mapContainer} className="h-72 w-full rounded-t-2xl" style={{ minHeight: '400px' }}></div>

      <div className="p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-2">Safe Walk Navigation</h2>
        <p className="text-gray-500 text-sm mb-6">Navigate safely with OpenStreetMap. Find well-lit areas, nearby hospitals, police stations, and shelters marked on the map.</p>
        
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <MapPin size={18} className="text-gray-400" />
            <input 
              type="text" 
              placeholder="Current Location" 
              value={currentLocation}
              onChange={(e) => setCurrentLocation(e.target.value)}
              className="bg-transparent border-none flex-1 focus:outline-none text-sm" 
            />
          </div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
            <Navigation size={18} className="text-red-400" />
            <input 
              type="text" 
              placeholder="Destination" 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="bg-transparent border-none flex-1 focus:outline-none text-sm" 
            />
          </div>
        </div>

        {/* Safe locations legend */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
          <p className="text-xs font-semibold text-blue-900 mb-2">Nearby Safe Locations:</p>
          <div className="space-y-1 text-xs text-blue-800">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span>Police Stations</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span>Hospitals</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span>Safe Shelters</span>
            </div>
          </div>
        </div>

        <button 
          onClick={mockCalculateRoute}
          disabled={calculating}
          className="w-full mt-6 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl font-medium transition-colors flex justify-center items-center gap-2"
        >
          {calculating ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <Shield size={18} />
              Find Safest Route
            </>
          )}
        </button>

        {/* Hidden Emergency Button */}
        <div className="mt-4 flex justify-center">
          <button 
            onClick={async () => {
              try {
                await fetch(`${import.meta.env.VITE_API_URL}/api/alerts`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ source: 'SafeRouteMap', location: { lat: 0, lng: 0 } })
                });
              } catch(e) { console.error('Silent alert failed'); }
            }}
            className="text-xs text-shop-primary/60 hover:text-shop-primary underline decoration-shop-primary/30 active:scale-95 transition-all"
          >
            Trigger Immediate Help
          </button>
        </div>
      </div>
    </div>
  );
}
