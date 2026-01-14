import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Map as MapIcon, Satellite, Navigation, ChevronDown, Route } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

interface Device {
  id: string;
  device_name: string;
  last_latitude: number | null;
  last_longitude: number | null;
  is_active: boolean;
  geofence_center_lat: number | null;
  geofence_center_lng: number | null;
  geofence_radius_km: number | null;
}

interface LocationHistory {
  id: string;
  device_id: string;
  latitude: number;
  longitude: number;
  recorded_at: string;
}

interface MapViewProps {
  devices: Device[];
  selectedDevice?: Device | null;
  mapboxToken?: string;
  onCenterDevice?: (device: Device) => void;
  locationHistory?: LocationHistory[];
}

type MapStyle = 'streets' | 'satellite';

const MAP_STYLES: Record<MapStyle, string> = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
};

const TRAIL_COLORS = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
];

export function MapView({ devices, selectedDevice, mapboxToken, onCenterDevice, locationHistory = [] }: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapStyle, setMapStyle] = useState<MapStyle>('streets');
  const [showTrails, setShowTrails] = useState(true);
  const prevDevicesRef = useRef<Device[]>([]);

  const defaultCenter: [number, number] = [122.5, 11.5];

  const getCenter = (): [number, number] => {
    if (selectedDevice?.last_longitude && selectedDevice?.last_latitude) {
      return [selectedDevice.last_longitude, selectedDevice.last_latitude];
    }
    
    const devicesWithLocation = devices.filter(d => d.last_latitude && d.last_longitude);
    if (devicesWithLocation.length > 0) {
      const avgLng = devicesWithLocation.reduce((sum, d) => sum + (d.last_longitude || 0), 0) / devicesWithLocation.length;
      const avgLat = devicesWithLocation.reduce((sum, d) => sum + (d.last_latitude || 0), 0) / devicesWithLocation.length;
      return [avgLng, avgLat];
    }
    
    return defaultCenter;
  };

  useEffect(() => {
    if (!mapContainer.current || !mapboxToken) return;

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: MAP_STYLES.streets,
      center: getCenter(),
      zoom: selectedDevice ? 15 : 10,
      pitch: 0,
    });

    map.current.addControl(
      new mapboxgl.NavigationControl({ visualizePitch: true }),
      'top-right'
    );

    map.current.on('load', () => {
      setIsMapReady(true);
    });

    return () => {
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current.clear();
      map.current?.remove();
    };
  }, [mapboxToken]);

  useEffect(() => {
    if (!map.current || !isMapReady) return;

    const currentDeviceIds = new Set(devices.map(d => d.id));
    
    markersRef.current.forEach((marker, deviceId) => {
      if (!currentDeviceIds.has(deviceId)) {
        marker.remove();
        markersRef.current.delete(deviceId);
      }
    });

    devices.forEach(device => {
      if (!device.last_latitude || !device.last_longitude) return;

      const isSelected = selectedDevice?.id === device.id;
      const existingMarker = markersRef.current.get(device.id);
      const newLngLat: [number, number] = [device.last_longitude, device.last_latitude];
      
      const prevDevice = prevDevicesRef.current.find(d => d.id === device.id);
      const hasLocationChanged = prevDevice && 
        (prevDevice.last_latitude !== device.last_latitude || 
         prevDevice.last_longitude !== device.last_longitude);

      if (existingMarker) {
        existingMarker.setLngLat(newLngLat);
        
        const el = existingMarker.getElement();
        el.style.width = isSelected ? '20px' : '14px';
        el.style.height = isSelected ? '20px' : '14px';
        el.style.background = isSelected ? '#f59e0b' : (device.is_active ? '#10b981' : '#6b7280');
        el.style.animation = isSelected ? 'pulse 1.5s infinite' : 'none';
        
        if (hasLocationChanged) {
          el.style.transition = 'all 0.3s ease';
          el.style.boxShadow = '0 0 20px 5px rgba(16, 185, 129, 0.8)';
          setTimeout(() => {
            el.style.boxShadow = '0 2px 10px rgba(0,0,0,0.3)';
          }, 1000);
        }
        
        existingMarker.setPopup(
          new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div style="padding: 6px;">
              <strong style="font-size: 12px;">${device.device_name}</strong>
              <p style="font-size: 10px; color: #666; margin-top: 2px;">
                ${device.is_active ? '🟢 Online' : '⚫ Offline'}
              </p>
            </div>
          `)
        );
      } else {
        const el = document.createElement('div');
        el.className = 'custom-marker';
        el.style.cssText = `
          width: ${isSelected ? '20px' : '14px'};
          height: ${isSelected ? '20px' : '14px'};
          background: ${isSelected ? '#f59e0b' : (device.is_active ? '#10b981' : '#6b7280')};
          border: 2px solid white;
          border-radius: 50%;
          box-shadow: 0 2px 10px rgba(0,0,0,0.3);
          cursor: pointer;
          transition: all 0.3s ease;
          ${isSelected ? 'animation: pulse 1.5s infinite;' : ''}
        `;

        if (!document.getElementById('marker-pulse-style')) {
          const style = document.createElement('style');
          style.id = 'marker-pulse-style';
          style.textContent = `
            @keyframes pulse {
              0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.7); }
              70% { box-shadow: 0 0 0 12px rgba(245, 158, 11, 0); }
              100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); }
            }
          `;
          document.head.appendChild(style);
        }

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 6px;">
            <strong style="font-size: 12px;">${device.device_name}</strong>
            <p style="font-size: 10px; color: #666; margin-top: 2px;">
              ${device.is_active ? '🟢 Online' : '⚫ Offline'}
            </p>
          </div>
        `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat(newLngLat)
          .setPopup(popup)
          .addTo(map.current!);

        markersRef.current.set(device.id, marker);
      }

      if (device.geofence_center_lat && device.geofence_center_lng && device.geofence_radius_km) {
        const sourceId = `geofence-${device.id}`;
        
        if (map.current?.getSource(sourceId)) {
          map.current.removeLayer(`${sourceId}-fill`);
          map.current.removeLayer(`${sourceId}-line`);
          map.current.removeSource(sourceId);
        }

        const center = [device.geofence_center_lng, device.geofence_center_lat];
        const radiusKm = device.geofence_radius_km;
        const points = 64;
        const coordinates = [];
        
        for (let i = 0; i <= points; i++) {
          const angle = (i / points) * 2 * Math.PI;
          const dx = radiusKm * Math.cos(angle);
          const dy = radiusKm * Math.sin(angle);
          const lat = center[1] + (dy / 111.32);
          const lng = center[0] + (dx / (111.32 * Math.cos(center[1] * Math.PI / 180)));
          coordinates.push([lng, lat]);
        }

        map.current?.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'Polygon',
              coordinates: [coordinates]
            }
          }
        });

        map.current?.addLayer({
          id: `${sourceId}-fill`,
          type: 'fill',
          source: sourceId,
          paint: {
            'fill-color': isSelected ? '#f59e0b' : '#3b82f6',
            'fill-opacity': 0.1
          }
        });

        map.current?.addLayer({
          id: `${sourceId}-line`,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': isSelected ? '#f59e0b' : '#3b82f6',
            'line-width': 2,
            'line-dasharray': [2, 2]
          }
        });
      }
    });

    if (selectedDevice?.last_longitude && selectedDevice?.last_latitude) {
      map.current.flyTo({
        center: [Number(selectedDevice.last_longitude), Number(selectedDevice.last_latitude)],
        zoom: 16,
        duration: 2000,
        essential: true
      });
    }

    prevDevicesRef.current = [...devices];
  }, [devices, selectedDevice, isMapReady]);

  useEffect(() => {
    if (!map.current || !isMapReady || !showTrails) return;

    devices.forEach((device, index) => {
      const trailSourceId = `trail-${device.id}`;
      try {
        if (map.current && map.current.getStyle() && map.current.getSource(trailSourceId)) {
          if (map.current.getLayer(`${trailSourceId}-line`)) {
            map.current.removeLayer(`${trailSourceId}-line`);
          }
          if (map.current.getLayer(`${trailSourceId}-points`)) {
            map.current.removeLayer(`${trailSourceId}-points`);
          }
          if (map.current.getSource(`${trailSourceId}-points-source`)) {
            map.current.removeSource(`${trailSourceId}-points-source`);
          }
          map.current.removeSource(trailSourceId);
        }
      } catch (e) {
        // Ignore
      }
    });

    if (!showTrails) return;

    const historyByDevice = locationHistory.reduce((acc, point) => {
      if (!acc[point.device_id]) acc[point.device_id] = [];
      acc[point.device_id].push(point);
      return acc;
    }, {} as Record<string, LocationHistory[]>);

    devices.forEach((device, index) => {
      const history = historyByDevice[device.id];
      if (!history || history.length < 2) return;

      const sortedHistory = [...history].sort(
        (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
      );

      const trailSourceId = `trail-${device.id}`;
      const color = TRAIL_COLORS[index % TRAIL_COLORS.length];
      const isSelected = selectedDevice?.id === device.id;

      const coordinates = sortedHistory.map(p => [Number(p.longitude), Number(p.latitude)]);

      map.current?.addSource(trailSourceId, {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates
          }
        }
      });

      map.current?.addLayer({
        id: `${trailSourceId}-line`,
        type: 'line',
        source: trailSourceId,
        paint: {
          'line-color': isSelected ? '#f59e0b' : color,
          'line-width': isSelected ? 3 : 2,
          'line-opacity': isSelected ? 0.9 : 0.6,
        }
      });

      map.current?.addSource(`${trailSourceId}-points-source`, {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: sortedHistory.slice(0, -1).map((p, i) => ({
            type: 'Feature' as const,
            properties: { index: i },
            geometry: {
              type: 'Point' as const,
              coordinates: [Number(p.longitude), Number(p.latitude)]
            }
          }))
        }
      });

      map.current?.addLayer({
        id: `${trailSourceId}-points`,
        type: 'circle',
        source: `${trailSourceId}-points-source`,
        paint: {
          'circle-radius': isSelected ? 4 : 2,
          'circle-color': isSelected ? '#f59e0b' : color,
          'circle-opacity': 0.7,
          'circle-stroke-width': 1,
          'circle-stroke-color': '#fff'
        }
      });
    });

    return () => {
      if (!map.current) return;
      
      devices.forEach((device) => {
        const trailSourceId = `trail-${device.id}`;
        try {
          if (map.current && map.current.getStyle()) {
            if (map.current.getLayer(`${trailSourceId}-line`)) {
              map.current.removeLayer(`${trailSourceId}-line`);
            }
            if (map.current.getLayer(`${trailSourceId}-points`)) {
              map.current.removeLayer(`${trailSourceId}-points`);
            }
            if (map.current.getSource(`${trailSourceId}-points-source`)) {
              map.current.removeSource(`${trailSourceId}-points-source`);
            }
            if (map.current.getSource(trailSourceId)) {
              map.current.removeSource(trailSourceId);
            }
          }
        } catch (e) {
          // Ignore
        }
      });
    };
  }, [devices, selectedDevice, isMapReady, locationHistory, showTrails]);

  const handleStyleChange = (style: MapStyle) => {
    if (!map.current) return;
    setMapStyle(style);
    map.current.setStyle(MAP_STYLES[style]);
    
    map.current.once('style.load', () => {
      setIsMapReady(true);
    });
  };

  const centerOnDevice = (device: Device) => {
    if (!map.current || !device.last_latitude || !device.last_longitude) return;
    
    map.current.flyTo({
      center: [device.last_longitude, device.last_latitude],
      zoom: 15,
      duration: 1500
    });
    
    if (onCenterDevice) {
      onCenterDevice(device);
    }
  };

  if (!mapboxToken) {
    return (
      <div className="relative w-full h-full min-h-[180px] rounded-lg overflow-hidden bg-[hsl(210,30%,12%)]">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, hsl(var(--primary)) 1px, transparent 0)`,
          backgroundSize: '20px 20px',
        }} />
        
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center p-3">
            <p className="text-xs text-muted-foreground mb-1">Mapbox token required</p>
            <p className="text-[10px] text-muted-foreground">
              Add your Mapbox token to enable maps
            </p>
          </div>
        </div>

        {devices.map((device, index) => {
          const isSelected = selectedDevice?.id === device.id;
          const top = 20 + (index * 25) % 60;
          const left = 20 + (index * 30) % 60;

          return (
            <div
              key={device.id}
              className={`absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${isSelected ? 'z-20 scale-125' : 'z-10'}`}
              style={{ top: `${top}%`, left: `${left}%` }}
            >
              <div className="relative flex flex-col items-center cursor-pointer group">
                <div className={`w-3 h-3 rounded-full ${device.is_active ? 'bg-success' : 'bg-muted-foreground'} shadow-lg ${isSelected ? 'ring-2 ring-accent/50' : ''} animate-pulse-slow`} />
                <div className={`absolute -top-6 px-1.5 py-0.5 rounded bg-card shadow-lg text-[9px] font-medium whitespace-nowrap transition-all ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                  {device.device_name}
                </div>
              </div>
            </div>
          );
        })}

        <div className="absolute bottom-2 left-2 right-2 p-2 rounded-lg glass">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">
              {devices.length} device{devices.length !== 1 ? 's' : ''}
            </span>
            <span className="text-[9px] text-muted-foreground">Demo</span>
          </div>
        </div>
      </div>
    );
  }

  const devicesWithLocation = devices.filter(d => d.last_latitude && d.last_longitude);

  return (
    <div className="relative w-full h-full min-h-[180px] rounded-lg overflow-hidden">
      <div ref={mapContainer} className="absolute inset-0" />
      
      {/* Map Controls - Compact for mobile */}
      <div className="absolute top-2 left-2 flex flex-wrap gap-1 z-10">
        {/* Map Style Toggle */}
        <div className="flex bg-card/90 backdrop-blur rounded overflow-hidden shadow-lg">
          <Button
            variant={mapStyle === 'streets' ? 'default' : 'ghost'}
            size="sm"
            className="rounded-none h-6 w-6 p-0"
            onClick={() => handleStyleChange('streets')}
          >
            <MapIcon className="h-3 w-3" />
          </Button>
          <Button
            variant={mapStyle === 'satellite' ? 'default' : 'ghost'}
            size="sm"
            className="rounded-none h-6 w-6 p-0"
            onClick={() => handleStyleChange('satellite')}
          >
            <Satellite className="h-3 w-3" />
          </Button>
        </div>

        {/* Trail Toggle */}
        <div className="flex items-center gap-1 bg-card/90 backdrop-blur rounded shadow-lg px-1.5 py-0.5">
          <Route className="h-3 w-3 text-muted-foreground" />
          <Switch
            id="show-trails"
            checked={showTrails}
            onCheckedChange={setShowTrails}
            className="scale-[0.6]"
          />
        </div>

        {/* Device Selector */}
        {devicesWithLocation.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" className="shadow-lg h-6 text-[10px] px-1.5">
                <Navigation className="h-3 w-3" />
                <ChevronDown className="h-2 w-2 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-36">
              {devicesWithLocation.map((device) => (
                <DropdownMenuItem
                  key={device.id}
                  onClick={() => centerOnDevice(device)}
                  className="cursor-pointer text-xs"
                >
                  <div className={`w-2 h-2 rounded-full mr-1.5 ${device.is_active ? 'bg-success' : 'bg-muted-foreground'}`} />
                  <span className="truncate">{device.device_name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Device Count Badge */}
      <div className="absolute bottom-2 left-2 px-2 py-1 bg-card/90 backdrop-blur rounded shadow-lg text-[10px] flex items-center gap-2">
        <span className="text-muted-foreground">
          {devicesWithLocation.length} device{devicesWithLocation.length !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
}
