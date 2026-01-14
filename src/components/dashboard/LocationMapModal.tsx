import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Map, Satellite, MapPin, Wifi, WifiOff, RefreshCw, AlertCircle, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Device {
  id: string;
  device_name: string;
  last_latitude: number | null;
  last_longitude: number | null;
  last_location_name: string | null;
  last_updated: string | null;
  is_active: boolean;
  geofence_center_lat: number | null;
  geofence_center_lng: number | null;
  geofence_radius_km: number | null;
}

interface LocationMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  device: Device | null;
  mapboxToken: string;
  isConnected: boolean;
}

type MapStyle = 'streets' | 'satellite';

const MAP_STYLES: Record<MapStyle, string> = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
};

export function LocationMapModal({ isOpen, onClose, device, mapboxToken, isConnected }: LocationMapModalProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [mapStyle, setMapStyle] = useState<MapStyle>('streets');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const mapLoadedRef = useRef(false);

  // Initialize map
  useEffect(() => {
    if (!isOpen || !mapContainer.current || !mapboxToken || !device) return;

    // Reset state
    setMapState('loading');
    setErrorMessage('');
    mapLoadedRef.current = false;

    // Clean up previous instance
    if (map.current) {
      map.current.remove();
      map.current = null;
    }

    const center: [number, number] = device.last_longitude && device.last_latitude 
      ? [Number(device.last_longitude), Number(device.last_latitude)]
      : [122.5, 11.5];

    try {
      mapboxgl.accessToken = mapboxToken;

      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: MAP_STYLES[mapStyle],
        center,
        zoom: 16,
        attributionControl: false,
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: false }),
        'top-right'
      );

      map.current.on('load', () => {
        mapLoadedRef.current = true;
        setMapState('ready');
        addMarker();
        addGeofence();
      });

      map.current.on('error', (e) => {
        console.error('Map error:', e);
        if (!mapLoadedRef.current) {
          setMapState('error');
          setErrorMessage('Failed to load map. Check your connection.');
        }
      });

      // Timeout fallback - use ref to check if map loaded
      const timeout = setTimeout(() => {
        if (!mapLoadedRef.current) {
          setMapState('error');
          setErrorMessage('Map loading timed out. Please retry.');
        }
      }, 15000);

      return () => {
        clearTimeout(timeout);
        markerRef.current?.remove();
        map.current?.remove();
        map.current = null;
      };
    } catch (error) {
      console.error('Map init error:', error);
      setMapState('error');
      setErrorMessage('Failed to initialize map.');
    }
  }, [isOpen, mapboxToken, device?.id, mapStyle]);

  const addMarker = () => {
    if (!map.current || !device?.last_latitude || !device?.last_longitude) return;

    markerRef.current?.remove();

    const el = document.createElement('div');
    el.innerHTML = `
      <div style="position: relative; width: 32px; height: 32px;">
        <div style="position: absolute; inset: 0; background: rgba(245, 158, 11, 0.4); border-radius: 50%; animation: pulse 1.5s ease-out infinite;"></div>
        <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 16px; height: 16px; background: #f59e0b; border: 2px solid white; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>
      </div>
    `;

    if (!document.getElementById('marker-pulse')) {
      const style = document.createElement('style');
      style.id = 'marker-pulse';
      style.textContent = `@keyframes pulse { 0% { transform: scale(0.8); opacity: 1; } 100% { transform: scale(2); opacity: 0; } }`;
      document.head.appendChild(style);
    }

    const popup = new mapboxgl.Popup({ offset: 20, closeButton: false }).setHTML(`
      <div style="padding: 8px; min-width: 150px;">
        <strong style="font-size: 14px;">${device.device_name}</strong>
        <p style="font-size: 12px; color: #666; margin: 4px 0 0;">📍 ${device.last_location_name || 'Unknown'}</p>
        ${device.last_updated ? `<p style="font-size: 11px; color: #888; margin: 2px 0 0;">Updated ${formatDistanceToNow(new Date(device.last_updated), { addSuffix: true })}</p>` : ''}
      </div>
    `);

    markerRef.current = new mapboxgl.Marker(el)
      .setLngLat([Number(device.last_longitude), Number(device.last_latitude)])
      .setPopup(popup)
      .addTo(map.current!);

    markerRef.current.togglePopup();
  };

  const addGeofence = () => {
    if (!map.current || !device?.geofence_center_lat || !device?.geofence_center_lng || !device?.geofence_radius_km) return;

    const sourceId = 'geofence';
    
    try {
      if (map.current.getSource(sourceId)) {
        map.current.removeLayer(`${sourceId}-fill`);
        map.current.removeLayer(`${sourceId}-line`);
        map.current.removeSource(sourceId);
      }
    } catch {}

    const center = [device.geofence_center_lng, device.geofence_center_lat];
    const radiusKm = device.geofence_radius_km;
    const coordinates = [];
    
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * 2 * Math.PI;
      const lat = center[1] + (radiusKm * Math.sin(angle) / 111.32);
      const lng = center[0] + (radiusKm * Math.cos(angle) / (111.32 * Math.cos(center[1] * Math.PI / 180)));
      coordinates.push([lng, lat]);
    }

    map.current.addSource(sourceId, {
      type: 'geojson',
      data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coordinates] } }
    });

    map.current.addLayer({
      id: `${sourceId}-fill`,
      type: 'fill',
      source: sourceId,
      paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.1 }
    });

    map.current.addLayer({
      id: `${sourceId}-line`,
      type: 'line',
      source: sourceId,
      paint: { 'line-color': '#3b82f6', 'line-width': 2, 'line-dasharray': [2, 2] }
    });
  };

  const handleStyleChange = (style: MapStyle) => {
    setMapStyle(style);
  };

  const handleRetry = () => {
    setMapState('loading');
    setErrorMessage('');
    // Force re-init by toggling style
    setMapStyle(prev => prev);
  };

  const centerOnDevice = () => {
    if (!map.current || !device?.last_latitude || !device?.last_longitude) return;
    map.current.flyTo({
      center: [Number(device.last_longitude), Number(device.last_latitude)],
      zoom: 16,
      duration: 1000
    });
  };

  if (!device) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[80vh] p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            {device.device_name}
          </DialogTitle>
          <DialogDescription className="flex items-center gap-2">
            {device.last_location_name || 'Location details'}
            {isConnected ? (
              <Badge variant="outline" className="text-green-500 border-green-500/30">
                <Wifi className="h-3 w-3 mr-1" /> Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                <WifiOff className="h-3 w-3 mr-1" /> Offline
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex-1 h-full min-h-[400px]">
          <div ref={mapContainer} className="absolute inset-0" />

          {/* Loading State */}
          {mapState === 'loading' && (
            <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Loading map...</p>
              </div>
            </div>
          )}

          {/* Error State */}
          {mapState === 'error' && (
            <div className="absolute inset-0 bg-background/90 flex items-center justify-center z-10">
              <div className="flex flex-col items-center gap-4 text-center p-6">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <div>
                  <p className="font-medium text-foreground">Map Load Failed</p>
                  <p className="text-sm text-muted-foreground mt-1">{errorMessage}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleRetry} size="sm">
                    <RefreshCw className="h-4 w-4 mr-1" /> Retry
                  </Button>
                  <Button variant="outline" size="sm" onClick={onClose}>
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Map Controls */}
          {mapState === 'ready' && (
            <>
              <div className="absolute top-4 left-4 flex gap-2 z-10">
                <div className="flex bg-card/90 backdrop-blur rounded-lg overflow-hidden shadow-lg">
                  <Button
                    variant={mapStyle === 'streets' ? 'default' : 'ghost'}
                    size="sm"
                    className="rounded-none"
                    onClick={() => handleStyleChange('streets')}
                  >
                    <Map className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={mapStyle === 'satellite' ? 'default' : 'ghost'}
                    size="sm"
                    className="rounded-none"
                    onClick={() => handleStyleChange('satellite')}
                  >
                    <Satellite className="h-4 w-4" />
                  </Button>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={centerOnDevice}
                  className="shadow-lg"
                >
                  <MapPin className="h-4 w-4 mr-1" /> Center
                </Button>
              </div>

              <div className="absolute bottom-4 left-4 px-3 py-2 bg-card/90 backdrop-blur rounded-lg shadow-lg text-xs">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${device.is_active ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                  <span>{device.is_active ? 'Active' : 'Inactive'}</span>
                  {device.last_updated && (
                    <span className="text-muted-foreground">
                      • {formatDistanceToNow(new Date(device.last_updated), { addSuffix: true })}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}