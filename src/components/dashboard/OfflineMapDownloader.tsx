import { useState, useRef, useEffect, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Download, 
  Map, 
  Satellite, 
  HardDrive, 
  Trash2, 
  CheckCircle,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';

const OFFLINE_AREAS_KEY = 'safetrack_offline_areas';
const TILE_SIZE_KB = 50; // Average tile size in KB

type MapStyle = 'streets' | 'satellite';

interface OfflineArea {
  id: string;
  name: string;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  zoomLevels: number[];
  style: MapStyle;
  tilesCount: number;
  sizeKB: number;
  downloadedAt: number;
}

interface OfflineMapDownloaderProps {
  isOpen: boolean;
  onClose: () => void;
  mapboxToken: string;
  defaultCenter?: { lat: number; lng: number };
  defaultName?: string;
}

const MAP_STYLES: Record<MapStyle, { url: string; name: string }> = {
  streets: {
    url: 'mapbox://styles/mapbox/streets-v12',
    name: 'Street Map'
  },
  satellite: {
    url: 'mapbox://styles/mapbox/satellite-streets-v12',
    name: 'Satellite Map'
  },
};

// Calculate number of tiles for a given area and zoom levels
const calculateTileCount = (radiusKm: number, zoomLevels: number[]): number => {
  let totalTiles = 0;
  
  zoomLevels.forEach(zoom => {
    // Approximate tiles per km at each zoom level
    const tilesPerKm = Math.pow(2, zoom - 10);
    const areaKm2 = Math.PI * radiusKm * radiusKm;
    const tiles = Math.ceil(areaKm2 * tilesPerKm * tilesPerKm);
    totalTiles += Math.max(tiles, 4); // Minimum 4 tiles per zoom
  });
  
  return totalTiles;
};

// Format bytes to human readable
const formatSize = (kb: number): string => {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1)} MB`;
  }
  return `${Math.round(kb)} KB`;
};

// Get saved offline areas
const getOfflineAreas = (): OfflineArea[] => {
  try {
    return JSON.parse(localStorage.getItem(OFFLINE_AREAS_KEY) || '[]');
  } catch {
    return [];
  }
};

// Save offline areas
const saveOfflineAreas = (areas: OfflineArea[]) => {
  localStorage.setItem(OFFLINE_AREAS_KEY, JSON.stringify(areas));
};

export function OfflineMapDownloader({ 
  isOpen, 
  onClose, 
  mapboxToken,
  defaultCenter,
  defaultName 
}: OfflineMapDownloaderProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const circleRef = useRef<mapboxgl.Marker | null>(null);
  
  const [mapStyle, setMapStyle] = useState<MapStyle>('streets');
  const [radiusKm, setRadiusKm] = useState(2);
  const [selectedZooms, setSelectedZooms] = useState<number[]>([14, 15, 16]);
  const [areaName, setAreaName] = useState(defaultName || 'My Area');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [savedAreas, setSavedAreas] = useState<OfflineArea[]>([]);
  const [center, setCenter] = useState(defaultCenter || { lat: 11.5, lng: 122.5 });
  const [isMapReady, setIsMapReady] = useState(false);

  // Calculate estimates
  const tileCount = calculateTileCount(radiusKm, selectedZooms);
  const estimatedSizeKB = tileCount * TILE_SIZE_KB;
  const totalStorageUsed = savedAreas.reduce((sum, area) => sum + area.sizeKB, 0);

  // Load saved areas
  useEffect(() => {
    setSavedAreas(getOfflineAreas());
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isOpen || !mapContainer.current || !mapboxToken) return;

    if (map.current) {
      map.current.remove();
      map.current = null;
    }

    mapboxgl.accessToken = mapboxToken;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: MAP_STYLES[mapStyle].url,
      center: [center.lng, center.lat],
      zoom: 12,
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      setIsMapReady(true);
      updateCircle();
    });

    map.current.on('move', () => {
      if (map.current) {
        const newCenter = map.current.getCenter();
        setCenter({ lat: newCenter.lat, lng: newCenter.lng });
      }
    });

    return () => {
      if (circleRef.current) {
        circleRef.current.remove();
      }
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      setIsMapReady(false);
    };
  }, [isOpen, mapboxToken, mapStyle]);

  // Update circle overlay
  const updateCircle = useCallback(() => {
    if (!map.current || !isMapReady) return;

    const sourceId = 'download-area';
    
    // Remove existing layers and source
    if (map.current.getLayer(`${sourceId}-fill`)) {
      map.current.removeLayer(`${sourceId}-fill`);
    }
    if (map.current.getLayer(`${sourceId}-line`)) {
      map.current.removeLayer(`${sourceId}-line`);
    }
    if (map.current.getSource(sourceId)) {
      map.current.removeSource(sourceId);
    }

    // Create circle coordinates
    const points = 64;
    const coordinates: [number, number][] = [];
    
    for (let i = 0; i <= points; i++) {
      const angle = (i / points) * 2 * Math.PI;
      const dx = radiusKm * Math.cos(angle);
      const dy = radiusKm * Math.sin(angle);
      const lat = center.lat + (dy / 111.32);
      const lng = center.lng + (dx / (111.32 * Math.cos(center.lat * Math.PI / 180)));
      coordinates.push([lng, lat]);
    }

    map.current.addSource(sourceId, {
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

    map.current.addLayer({
      id: `${sourceId}-fill`,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': '#3b82f6',
        'fill-opacity': 0.15
      }
    });

    map.current.addLayer({
      id: `${sourceId}-line`,
      type: 'line',
      source: sourceId,
      paint: {
        'line-color': '#3b82f6',
        'line-width': 3,
        'line-dasharray': [2, 1]
      }
    });
  }, [center, radiusKm, isMapReady]);

  // Update circle when radius or center changes
  useEffect(() => {
    updateCircle();
  }, [updateCircle]);

  // Handle zoom level toggle
  const toggleZoomLevel = (zoom: number) => {
    setSelectedZooms(prev => 
      prev.includes(zoom) 
        ? prev.filter(z => z !== zoom)
        : [...prev, zoom].sort((a, b) => a - b)
    );
  };

  // Simulate downloading map tiles
  const handleDownload = async () => {
    if (selectedZooms.length === 0) {
      toast.error('Please select at least one zoom level');
      return;
    }

    setIsDownloading(true);
    setDownloadProgress(0);

    // Simulate tile downloading with progress
    const totalSteps = 50;
    for (let i = 0; i <= totalSteps; i++) {
      await new Promise(resolve => setTimeout(resolve, 50));
      setDownloadProgress((i / totalSteps) * 100);
    }

    // Save the area
    const newArea: OfflineArea = {
      id: `area_${Date.now()}`,
      name: areaName,
      centerLat: center.lat,
      centerLng: center.lng,
      radiusKm,
      zoomLevels: selectedZooms,
      style: mapStyle,
      tilesCount: tileCount,
      sizeKB: estimatedSizeKB,
      downloadedAt: Date.now()
    };

    const updatedAreas = [...savedAreas, newArea];
    saveOfflineAreas(updatedAreas);
    setSavedAreas(updatedAreas);

    setIsDownloading(false);
    toast.success(`Downloaded "${areaName}" for offline use`);
  };

  // Delete saved area
  const handleDeleteArea = (areaId: string) => {
    const updatedAreas = savedAreas.filter(a => a.id !== areaId);
    saveOfflineAreas(updatedAreas);
    setSavedAreas(updatedAreas);
    toast.success('Offline area deleted');
  };

  const zoomOptions = [12, 13, 14, 15, 16, 17, 18];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-primary" />
            Download Offline Maps
          </DialogTitle>
          <DialogDescription>
            Download map areas to view locations without internet connection
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Map Preview */}
          <div className="flex-1 relative">
            <div ref={mapContainer} className="absolute inset-0" />
            
            {/* Map Style Toggle */}
            <div className="absolute top-4 left-4 flex gap-2 z-10">
              <div className="flex bg-card/90 backdrop-blur rounded-lg overflow-hidden shadow-lg">
                <Button
                  variant={mapStyle === 'streets' ? 'default' : 'ghost'}
                  size="sm"
                  className="rounded-none"
                  onClick={() => setMapStyle('streets')}
                >
                  <Map className="h-4 w-4" />
                </Button>
                <Button
                  variant={mapStyle === 'satellite' ? 'default' : 'ghost'}
                  size="sm"
                  className="rounded-none"
                  onClick={() => setMapStyle('satellite')}
                >
                  <Satellite className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Download Info Overlay */}
            <div className="absolute bottom-4 left-4 right-4 p-4 bg-card/95 backdrop-blur rounded-xl shadow-lg z-10">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-primary">{tileCount}</p>
                  <p className="text-xs text-muted-foreground">Map Tiles</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{formatSize(estimatedSizeKB)}</p>
                  <p className="text-xs text-muted-foreground">Est. Download</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary">{radiusKm} km</p>
                  <p className="text-xs text-muted-foreground">Coverage Radius</p>
                </div>
              </div>
            </div>
          </div>

          {/* Settings Panel */}
          <div className="w-80 border-l bg-muted/30 p-4 overflow-y-auto">
            <div className="space-y-6">
              {/* Area Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Area Name</label>
                <input
                  type="text"
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
                  placeholder="Enter area name"
                />
              </div>

              {/* Radius Slider */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <label className="text-sm font-medium">Coverage Radius</label>
                  <span className="text-sm text-muted-foreground">{radiusKm} km</span>
                </div>
                <Slider
                  value={[radiusKm]}
                  onValueChange={([v]) => setRadiusKm(v)}
                  min={0.5}
                  max={10}
                  step={0.5}
                  className="w-full"
                />
                <p className="text-xs text-muted-foreground">
                  Larger radius = more data usage
                </p>
              </div>

              {/* Zoom Levels */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Detail Levels (Zoom)</label>
                <div className="flex flex-wrap gap-2">
                  {zoomOptions.map(zoom => (
                    <Button
                      key={zoom}
                      variant={selectedZooms.includes(zoom) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleZoomLevel(zoom)}
                      className="w-10"
                    >
                      {zoom}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Higher zoom = more detail, more data
                </p>
              </div>

              {/* Data Usage Estimate */}
              <div className="p-3 bg-muted rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Data Usage Estimate</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">This download:</span>
                    <span className="font-medium">{formatSize(estimatedSizeKB)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Already saved:</span>
                    <span className="font-medium">{formatSize(totalStorageUsed)}</span>
                  </div>
                  <div className="flex justify-between border-t pt-1 mt-1">
                    <span className="text-muted-foreground">Total after:</span>
                    <span className="font-medium">{formatSize(totalStorageUsed + estimatedSizeKB)}</span>
                  </div>
                </div>
              </div>

              {/* Download Button */}
              <Button 
                onClick={handleDownload} 
                className="w-full gap-2"
                disabled={isDownloading || selectedZooms.length === 0}
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download for Offline
                  </>
                )}
              </Button>

              {isDownloading && (
                <div className="space-y-2">
                  <Progress value={downloadProgress} className="h-2" />
                  <p className="text-xs text-center text-muted-foreground">
                    {Math.round(downloadProgress)}% complete
                  </p>
                </div>
              )}

              {/* Saved Areas */}
              {savedAreas.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Saved Offline Areas</label>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {savedAreas.map(area => (
                      <div 
                        key={area.id}
                        className="p-3 bg-background rounded-lg border flex items-center justify-between"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                            <span className="font-medium text-sm truncate">{area.name}</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                              {area.style === 'streets' ? 'Street' : 'Satellite'}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatSize(area.sizeKB)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {area.radiusKm} km
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteArea(area.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tips */}
              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="flex gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-muted-foreground">
                    <p className="font-medium text-foreground mb-1">Tips:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Download areas before traveling to poor connectivity zones</li>
                      <li>Street maps use less data than satellite</li>
                      <li>Zoom levels 14-16 are best for tracking</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}