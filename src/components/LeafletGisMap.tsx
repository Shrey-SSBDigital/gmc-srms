import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface GisMapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  tone?: 'emerald' | 'rose' | 'amber' | 'indigo' | 'sky';
  pulse?: boolean;
}

interface LeafletGisMapProps {
  markers: GisMapMarker[];
  center?: [number, number];
  zoom?: number;
  focusedId?: string;
  heightClass?: string;
  defaultLayer?: 'streets' | 'satellite';
  onMarkerClick?: (id: string) => void;
}

const TONE_HEX: Record<NonNullable<GisMapMarker['tone']>, string> = {
  emerald: '#10b981',
  rose: '#f43f5e',
  amber: '#f59e0b',
  indigo: '#6366f1',
  sky: '#0ea5e9',
};

const GOOGLE_STREETS_URL = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
const GOOGLE_HYBRID_URL = 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';

/**
 * Interactive Leaflet map backed by Google Maps street and satellite/hybrid tile layers.
 */
export const LeafletGisMap: React.FC<LeafletGisMapProps> = ({
  markers,
  center = [26.1542, 91.7342],
  zoom = 13,
  focusedId,
  heightClass = 'h-64',
  defaultLayer = 'streets',
  onMarkerClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerInstancesRef = useRef<Record<string, L.Marker>>({});
  const [layerMode, setLayerMode] = useState<'streets' | 'satellite'>(defaultLayer);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    const tileUrl = layerMode === 'satellite' ? GOOGLE_HYBRID_URL : GOOGLE_STREETS_URL;
    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 20,
      attribution: '&copy; Google Maps · GMC GIS',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    markersLayerRef.current = layerGroup;

    // Ensure map renders cleanly if mounted inside a grid or modal
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      markerInstancesRef.current = {};
    };
  }, []);

  // Switch Google Maps tile layer (Streets vs Satellite Hybrid)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileUrl = layerMode === 'satellite' ? GOOGLE_HYBRID_URL : GOOGLE_STREETS_URL;
    tileLayerRef.current = L.tileLayer(tileUrl, {
      maxZoom: 20,
      attribution: '&copy; Google Maps · GMC GIS',
    }).addTo(map);
  }, [layerMode]);

  // Render markers whenever marker list changes
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markerInstancesRef.current = {};

    markers.forEach((m) => {
      const color = TONE_HEX[m.tone ?? 'indigo'];
      const pulseRing = m.pulse
        ? `<span style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${color};opacity:0.65;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>`
        : '';

      const icon = L.divIcon({
        className: 'gmc-leaflet-pin',
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:22px;height:22px;">
            ${pulseRing}
            <span style="width:14px;height:14px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.45);display:block;"></span>
          </div>
        `,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        popupAnchor: [0, -10],
      });

      const marker = L.marker([m.lat, m.lng], { icon });
      const popupHtml = `
        <div style="font-family:Inter,system-ui,sans-serif;min-width:150px;">
          <div style="font-weight:700;font-size:12px;color:#0f172a;">${m.title}</div>
          ${m.subtitle ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${m.subtitle}</div>` : ''}
          <div style="font-size:10px;font-family:monospace;color:#64748b;margin-top:4px;">${m.lat.toFixed(5)}, ${m.lng.toFixed(5)}</div>
        </div>
      `;
      marker.bindPopup(popupHtml);

      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(m.id));
      }

      marker.addTo(layerGroup);
      markerInstancesRef.current[m.id] = marker;
    });
  }, [markers, onMarkerClick]);

  // Pan/zoom when center/zoom/focusedId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (focusedId && markerInstancesRef.current[focusedId]) {
      const target = markerInstancesRef.current[focusedId];
      const latLng = target.getLatLng();
      map.setView(latLng, Math.max(zoom, 15), { animate: true });
      target.openPopup();
    } else {
      map.setView(center, zoom, { animate: true });
    }
  }, [center[0], center[1], zoom, focusedId]);

  return (
    <div className={`relative z-0 isolate w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 bg-slate-100`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      <div className="absolute top-2.5 right-2.5 z-[400] flex rounded-lg overflow-hidden shadow-md border border-slate-200 bg-white/95 backdrop-blur-sm text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setLayerMode('streets')}
          className={`px-2.5 py-1 cursor-pointer transition ${
            layerMode === 'streets' ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Map
        </button>
        <button
          type="button"
          onClick={() => setLayerMode('satellite')}
          className={`px-2.5 py-1 cursor-pointer transition ${
            layerMode === 'satellite' ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          Satellite
        </button>
      </div>
    </div>
  );
};
