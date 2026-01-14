import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { fingerprint, deviceInfo, action, userId } = await req.json();
    
    // Get client IP from headers
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    console.log(`Device fingerprint check - Action: ${action}, Fingerprint: ${fingerprint?.substring(0, 16)}..., IP: ${clientIp}`);

    if (!fingerprint) {
      return new Response(
        JSON.stringify({ error: 'Missing fingerprint' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Maximum signups allowed per IP address
    const MAX_SIGNUPS_PER_IP = 3;

    if (action === 'check') {
      // First check if IP is permanently blocked
      if (clientIp !== 'unknown') {
        const { data: blockedIp, error: blockedError } = await supabase
          .from('blocked_ips')
          .select('id, reason')
          .eq('ip_address', clientIp)
          .maybeSingle();

        if (blockedError) {
          console.error('Error checking blocked IPs:', blockedError);
        } else if (blockedIp) {
          console.log(`IP ${clientIp} is permanently blocked`);
          return new Response(
            JSON.stringify({ 
              allowed: false, 
              reason: blockedIp.reason || 'This network has been permanently blocked due to suspicious activity.',
              blockType: 'blocked_ip'
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Check if fingerprint already exists
      const { data: existingFingerprint, error: fingerprintError } = await supabase
        .from('device_fingerprints')
        .select('id, user_id, created_at')
        .eq('fingerprint_hash', fingerprint)
        .maybeSingle();

      if (fingerprintError) {
        console.error('Error checking fingerprint:', fingerprintError);
        throw fingerprintError;
      }

      if (existingFingerprint) {
        console.log(`Fingerprint already registered by user: ${existingFingerprint.user_id}`);
        return new Response(
          JSON.stringify({ 
            allowed: false, 
            reason: 'This device has already been used to create an account. Only one account per device is allowed.',
            blockType: 'fingerprint',
            existingUserId: existingFingerprint.user_id
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if IP address has been used too many times
      if (clientIp !== 'unknown') {
        const { data: ipRecords, error: ipError } = await supabase
          .from('device_fingerprints')
          .select('id, user_id, created_at')
          .eq('ip_address', clientIp);

        if (ipError) {
          console.error('Error checking IP:', ipError);
          // Don't block on IP check error, just log it
        } else if (ipRecords && ipRecords.length >= MAX_SIGNUPS_PER_IP) {
          console.log(`IP ${clientIp} has ${ipRecords.length} signups, blocking`);
          return new Response(
            JSON.stringify({ 
              allowed: false, 
              reason: `Too many accounts have been created from this network. Maximum ${MAX_SIGNUPS_PER_IP} accounts per network allowed.`,
              blockType: 'ip',
              ipSignupCount: ipRecords.length
            }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      console.log('Fingerprint and IP checks passed, signup allowed');
      return new Response(
        JSON.stringify({ allowed: true, clientIp }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } else if (action === 'register') {
      if (!userId) {
        return new Response(
          JSON.stringify({ error: 'Missing userId for registration' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get client IP from headers
      const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                       req.headers.get('x-real-ip') || 
                       'unknown';

      // Register the fingerprint
      const { error: insertError } = await supabase
        .from('device_fingerprints')
        .insert({
          fingerprint_hash: fingerprint,
          user_id: userId,
          device_info: deviceInfo || {},
          ip_address: clientIp
        });

      if (insertError) {
        // If duplicate, it's fine - device already registered
        if (insertError.code === '23505') {
          console.log('Fingerprint already exists, skipping registration');
          return new Response(
            JSON.stringify({ success: true, message: 'Device already registered' }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        console.error('Error registering fingerprint:', insertError);
        throw insertError;
      }

      console.log(`Fingerprint registered for user: ${userId}`);
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in check-device-fingerprint:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
