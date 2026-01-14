import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      device_token, 
      device_info 
    } = await req.json();

    if (!device_token) {
      console.log('Missing device_token in request');
      return new Response(
        JSON.stringify({ error: 'Device token is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Validating device token:', device_token);

    // Initialize Supabase client with service role key to bypass RLS
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Look up the device by token
    const { data: device, error } = await supabase
      .from('tracked_devices')
      .select('id, device_name, device_token')
      .eq('device_token', device_token)
      .maybeSingle();

    if (error) {
      console.error('Database error:', error);
      return new Response(
        JSON.stringify({ error: 'Database error', valid: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!device) {
      console.log('Device not found for token:', device_token);
      return new Response(
        JSON.stringify({ valid: false, error: 'Invalid token' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update device info if provided
    if (device_info) {
      const updateData: Record<string, any> = {};
      
      if (device_info.brand) updateData.device_brand = device_info.brand;
      if (device_info.model) updateData.device_model = device_info.model;
      if (device_info.os) updateData.device_os = device_info.os;
      if (device_info.osVersion) updateData.device_os_version = device_info.osVersion;
      if (device_info.browser) updateData.device_browser = device_info.browser;
      if (device_info.deviceType) updateData.device_type = device_info.deviceType;
      if (typeof device_info.batteryLevel === 'number') updateData.battery_level = device_info.batteryLevel;
      if (typeof device_info.batteryCharging === 'boolean') updateData.battery_charging = device_info.batteryCharging;

      if (Object.keys(updateData).length > 0) {
        const { error: updateError } = await supabase
          .from('tracked_devices')
          .update(updateData)
          .eq('id', device.id);

        if (updateError) {
          console.error('Error updating device info:', updateError);
        } else {
          console.log('Device info updated successfully');
        }
      }
    }

    console.log('Device found:', device.device_name);
    return new Response(
      JSON.stringify({ 
        valid: true, 
        device_name: device.device_name,
        device_token: device.device_token
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error validating token:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', valid: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
