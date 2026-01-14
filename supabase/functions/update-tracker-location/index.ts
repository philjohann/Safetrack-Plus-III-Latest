import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Reverse geocode using Mapbox - improved with better type filtering
async function reverseGeocode(latitude: number, longitude: number): Promise<string | null> {
  const mapboxToken = Deno.env.get('MAPBOX_PUBLIC_TOKEN');
  if (!mapboxToken) {
    console.log('No Mapbox token available for geocoding');
    return null;
  }

  try {
    // Use place and locality for more accurate results
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json?access_token=${mapboxToken}&types=place,locality,address&limit=1&language=en`;
    console.log('Geocoding request for:', latitude, longitude);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('Mapbox geocoding failed:', response.status, await response.text());
      return null;
    }

    const data = await response.json();
    console.log('Geocoding response:', JSON.stringify(data.features?.[0]?.place_name || 'no result'));
    
    if (data.features && data.features.length > 0) {
      // Get a shorter, more readable name
      const feature = data.features[0];
      const placeName = feature.place_name;
      
      // Try to get context for a cleaner name
      if (feature.context) {
        const place = feature.context.find((c: any) => c.id.startsWith('place.'));
        const region = feature.context.find((c: any) => c.id.startsWith('region.'));
        if (place && region) {
          return `${place.text}, ${region.text}`;
        } else if (place) {
          return place.text;
        }
      }
      
      return placeName;
    }
    
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { device_token, latitude, longitude, location_name, battery_level, battery_charging } = await req.json();

    console.log('Received location update request:', { 
      device_token: device_token?.substring(0, 8) + '...', 
      latitude, 
      longitude,
      battery_level
    });

    if (!device_token || latitude === undefined || longitude === undefined) {
      console.error('Missing required fields');
      return new Response(
        JSON.stringify({ error: 'Missing required fields: device_token, latitude, longitude' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with service role for elevated access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find device by token
    const { data: device, error: deviceError } = await supabase
      .from('tracked_devices')
      .select('id, device_name, user_id')
      .eq('device_token', device_token)
      .maybeSingle();

    if (deviceError) {
      console.error('Error finding device:', deviceError);
      return new Response(
        JSON.stringify({ error: 'Database error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!device) {
      console.error('Device not found for token:', device_token?.substring(0, 8) + '...');
      return new Response(
        JSON.stringify({ error: 'Device not found. Please check registration.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Found device:', device.device_name, 'for user:', device.user_id);

    // Reverse geocode to get address
    let resolvedLocationName = location_name;
    if (!resolvedLocationName) {
      console.log('Reverse geocoding location...');
      resolvedLocationName = await reverseGeocode(latitude, longitude);
      console.log('Geocoded address:', resolvedLocationName);
    }

    // Update device location and battery status
    const updateData: Record<string, any> = {
      last_latitude: latitude,
      last_longitude: longitude,
      last_location_name: resolvedLocationName || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
      last_updated: new Date().toISOString(),
      is_active: true
    };

    // Add battery info if provided
    if (typeof battery_level === 'number') {
      updateData.battery_level = battery_level;
    }
    if (typeof battery_charging === 'boolean') {
      updateData.battery_charging = battery_charging;
    }

    const { error: updateError } = await supabase
      .from('tracked_devices')
      .update(updateData)
      .eq('id', device.id);

    if (updateError) {
      console.error('Error updating device location:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update location' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Record in location history
    const { error: historyError } = await supabase
      .from('location_history')
      .insert({
        device_id: device.id,
        latitude,
        longitude,
        location_name: resolvedLocationName || null
      });

    if (historyError) {
      console.error('Error recording location history:', historyError);
      // Don't fail the request for history errors
    }

    console.log('Location updated successfully for device:', device.device_name);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Location updated',
        device_name: device.device_name,
        address: resolvedLocationName
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
