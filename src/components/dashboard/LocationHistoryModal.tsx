import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MapPin, Clock, Loader2, History, Map, List, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { TrackedDevice } from '@/types';
import { format } from 'date-fns';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MAPBOX_TOKEN = 'pk.eyJ1IjoicGhpbGpvaGFubjIiLCJhIjoiY21pc2xwOXo1MTUwNzNmcHc5ZjFsNjJtayJ9.akbl7hWvfPDT2KQYClvpTA';

interface LocationHistoryEntry {
  id: string;
  latitude: number;
  longitude: number;
  location_name: string | null;
  recorded_at: string;
}

interface LocationHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  device: TrackedDevice | null;
  history: LocationHistoryEntry[];
  isLoading: boolean;
  onConfirm: () => void;
  userBalance: number;
}

export function LocationHistoryModal({
  open,
  onOpenChange,
  device,
  history,
  isLoading,
  onConfirm,
  userBalance
}: LocationHistoryModalProps) {
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('map');
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const cost = 1.90;
  const canAfford = userBalance >= cost;

  const handleConfirm = () => {
    setHasConfirmed(true);
    onConfirm();
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      setHasConfirmed(false);
      setActiveTab('map');
    }
    onOpenChange(open);
  };

  const exportToCSV = () => {
    const headers = ['#', 'Date & Time', 'Location', 'Latitude', 'Longitude'];
    const rows = history.map((entry, index) => [
      history.length - index,
      format(new Date(entry.recorded_at), 'yyyy-MM-dd HH:mm:ss'),
      entry.location_name || 'Unknown',
      entry.latitude.toFixed(6),
      entry.longitude.toFixed(6)
    ]);

    const csvContent = [
      `Location History - ${device?.name}`,
      `Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}`,
      '',
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `location-history-${device?.name?.replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.text('Location History Report', 14, 20);
    
    // Device info
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Device: ${device?.name}`, 14, 30);
    doc.text(`Generated: ${format(new Date(), 'MMMM d, yyyy h:mm a')}`, 14, 36);
    doc.text(`Period: Last 12 hours`, 14, 42);
    doc.text(`Total Locations: ${history.length}`, 14, 48);

    // Table
    const tableData = history.map((entry, index) => [
      history.length - index,
      format(new Date(entry.recorded_at), 'MMM d, h:mm a'),
      entry.location_name || 'Unknown location',
      `${entry.latitude.toFixed(5)}, ${entry.longitude.toFixed(5)}`
    ]);

    autoTable(doc, {
      startY: 55,
      head: [['#', 'Date & Time', 'Location', 'Coordinates']],
      body: tableData,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [59, 130, 246] },
      alternateRowStyles: { fillColor: [245, 247, 250] }
    });

    doc.save(`location-history-${device?.name?.replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  // Initialize map when history is loaded
  useEffect(() => {
    if (!hasConfirmed || isLoading || history.length === 0 || !mapContainer.current || activeTab !== 'map') return;

    // Clean up existing map
    if (map.current) {
      map.current.remove();
      map.current = null;
    }
    markersRef.current = [];

    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Calculate bounds
    const lngs = history.map(h => h.longitude);
    const lats = history.map(h => h.latitude);
    const bounds = new mapboxgl.LngLatBounds(
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)]
    );

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      bounds: bounds,
      fitBoundsOptions: { padding: 50 }
    });

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.current.on('load', () => {
      if (!map.current) return;

      // Create trail line coordinates (reverse for chronological order - oldest to newest)
      const coordinates = [...history].reverse().map(entry => [entry.longitude, entry.latitude]);

      // Add trail line
      map.current.addSource('trail', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: coordinates
          }
        }
      });

      // Trail outline for visibility
      map.current.addLayer({
        id: 'trail-outline',
        type: 'line',
        source: 'trail',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#ffffff',
          'line-width': 6,
          'line-opacity': 0.8
        }
      });

      // Main trail line with gradient effect
      map.current.addLayer({
        id: 'trail-line',
        type: 'line',
        source: 'trail',
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': '#3b82f6',
          'line-width': 4,
          'line-opacity': 0.9
        }
      });

      // Add markers for each point
      history.forEach((entry, index) => {
        const isStart = index === history.length - 1; // Oldest point (start)
        const isEnd = index === 0; // Newest point (end)
        
        // Create marker element
        const el = document.createElement('div');
        el.className = 'history-marker';
        
        if (isStart) {
          el.style.cssText = `
            width: 24px; height: 24px; border-radius: 50%;
            background: linear-gradient(135deg, #22c55e, #16a34a);
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex; align-items: center; justify-content: center;
            color: white; font-size: 10px; font-weight: bold;
          `;
          el.innerHTML = 'S';
        } else if (isEnd) {
          el.style.cssText = `
            width: 24px; height: 24px; border-radius: 50%;
            background: linear-gradient(135deg, #ef4444, #dc2626);
            border: 3px solid white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex; align-items: center; justify-content: center;
            color: white; font-size: 10px; font-weight: bold;
          `;
          el.innerHTML = 'E';
        } else {
          el.style.cssText = `
            width: 12px; height: 12px; border-radius: 50%;
            background: #3b82f6;
            border: 2px solid white;
            box-shadow: 0 1px 4px rgba(0,0,0,0.2);
          `;
        }

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="padding: 8px;">
            <p style="font-weight: 600; margin: 0 0 4px 0; font-size: 13px;">
              ${isStart ? '🟢 Start' : isEnd ? '🔴 Current' : `📍 Point #${history.length - index}`}
            </p>
            <p style="margin: 0 0 4px 0; font-size: 12px; color: #666;">
              ${entry.location_name || `${entry.latitude.toFixed(5)}, ${entry.longitude.toFixed(5)}`}
            </p>
            <p style="margin: 0; font-size: 11px; color: #999;">
              ${format(new Date(entry.recorded_at), 'MMM d, h:mm a')}
            </p>
          </div>
        `);

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([entry.longitude, entry.latitude])
          .setPopup(popup)
          .addTo(map.current!);

        markersRef.current.push(marker);
      });
    });

    return () => {
      markersRef.current.forEach(marker => marker.remove());
      markersRef.current = [];
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [hasConfirmed, isLoading, history, activeTab]);

  if (!device) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            Location History
          </DialogTitle>
          <DialogDescription>
            {hasConfirmed 
              ? `Showing location history for ${device.name} (last 12 hours)`
              : `View 12-hour location history for ${device.name} at 30-minute intervals.`
            }
          </DialogDescription>
        </DialogHeader>

        {!hasConfirmed ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-muted/50 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Device:</span>
                <span className="font-medium">{device.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">History Period:</span>
                <span className="font-medium">Last 12 hours</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Interval:</span>
                <span className="font-medium">Every 30 minutes</span>
              </div>
              <div className="flex justify-between text-sm border-t pt-2 mt-2">
                <span className="text-muted-foreground">Service Cost:</span>
                <span className="font-bold text-primary">₱{cost.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Your Balance:</span>
                <span className={`font-medium ${canAfford ? 'text-success' : 'text-destructive'}`}>
                  ₱{userBalance.toFixed(2)}
                </span>
              </div>
            </div>

            {!canAfford && (
              <p className="text-sm text-destructive text-center">
                Insufficient balance. Please top up to use this service.
              </p>
            )}

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button 
                className="flex-1" 
                onClick={handleConfirm}
                disabled={!canAfford || isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Loading...
                  </>
                ) : (
                  `Pay ₱${cost.toFixed(2)}`
                )}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
                <p className="text-sm text-muted-foreground">Fetching location history...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8">
                <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No location history found for the last 12 hours.</p>
              </div>
            ) : (
              <>
                {/* Legend */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-green-500 border border-white shadow-sm" />
                      <span className="text-muted-foreground">Start</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-6 h-1 bg-blue-500 rounded" />
                      <span className="text-muted-foreground">Trail</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded-full bg-red-500 border border-white shadow-sm" />
                      <span className="text-muted-foreground">End</span>
                    </div>
                  </div>
                  
                  {/* Export buttons */}
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={exportToCSV} className="h-7 text-xs">
                      <FileSpreadsheet className="h-3 w-3 mr-1" />
                      CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={exportToPDF} className="h-7 text-xs">
                      <FileText className="h-3 w-3 mr-1" />
                      PDF
                    </Button>
                  </div>
                </div>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="map" className="flex items-center gap-2">
                      <Map className="h-4 w-4" />
                      Map View
                    </TabsTrigger>
                    <TabsTrigger value="list" className="flex items-center gap-2">
                      <List className="h-4 w-4" />
                      List View
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="map" className="mt-4">
                    <div 
                      ref={mapContainer} 
                      className="w-full h-[350px] rounded-lg overflow-hidden border"
                    />
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      {history.length} locations • Click markers for details
                    </p>
                  </TabsContent>
                  
                  <TabsContent value="list" className="mt-4">
                    <ScrollArea className="h-[350px] pr-4">
                      <div className="space-y-3">
                        {history.map((entry, index) => {
                          const isStart = index === history.length - 1;
                          const isEnd = index === 0;
                          return (
                            <div 
                              key={entry.id} 
                              className={`p-3 rounded-lg bg-muted/50 border-l-4 ${
                                isStart ? 'border-green-500' : isEnd ? 'border-red-500' : 'border-primary'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <MapPin className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                                  isStart ? 'text-green-500' : isEnd ? 'text-red-500' : 'text-primary'
                                }`} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium">
                                    {entry.location_name || `${entry.latitude.toFixed(6)}, ${entry.longitude.toFixed(6)}`}
                                  </p>
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                                    <Clock className="h-3 w-3" />
                                    {format(new Date(entry.recorded_at), 'MMM d, h:mm a')}
                                  </div>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded ${
                                  isStart ? 'bg-green-500/20 text-green-600' : 
                                  isEnd ? 'bg-red-500/20 text-red-600' : 
                                  'bg-muted text-muted-foreground'
                                }`}>
                                  {isStart ? 'Start' : isEnd ? 'Current' : `#${history.length - index}`}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>
              </>
            )}

            <Button variant="outline" className="w-full" onClick={() => handleClose(false)}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
