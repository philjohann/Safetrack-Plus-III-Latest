import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ReferralBonusEmailRequest {
  referrerEmail: string;
  referrerName: string;
  referredName: string;
  bonusAmount: number;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { referrerEmail, referrerName, referredName, bonusAmount }: ReferralBonusEmailRequest = await req.json();

    console.log("Sending referral bonus email to:", referrerEmail);

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "SafeTrack Plus III <onboarding@resend.dev>",
        to: [referrerEmail],
        subject: "🎉 Your Referral Bonus Has Been Credited!",
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 12px; padding: 30px; text-align: center; margin-bottom: 24px;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Congratulations${referrerName ? `, ${referrerName}` : ''}!</h1>
            </div>
            
            <div style="background: #f9fafb; border-radius: 8px; padding: 24px; margin-bottom: 24px;">
              <p style="font-size: 16px; margin: 0 0 16px 0;">
                Great news! <strong>${referredName || 'Your referral'}</strong> has verified their email address, and your referral bonus has been credited to your account.
              </p>
              
              <div style="background: white; border: 2px solid #10b981; border-radius: 8px; padding: 20px; text-align: center;">
                <p style="margin: 0 0 8px 0; color: #6b7280; font-size: 14px;">Bonus Credited</p>
                <p style="margin: 0; font-size: 32px; font-weight: bold; color: #10b981;">₱${bonusAmount.toFixed(2)}</p>
              </div>
            </div>
            
            <p style="font-size: 14px; color: #6b7280; margin-bottom: 24px;">
              Keep referring friends to earn more bonuses! Each verified referral earns you ₱15 (up to 30 referrals).
            </p>
            
            <div style="text-align: center;">
              <a href="https://safetrack-plus.com/dashboard" style="display: inline-block; background: #10b981; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
                View Your Dashboard
              </a>
            </div>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
            
            <p style="font-size: 12px; color: #9ca3af; text-align: center;">
              SafeTrack Plus III - Keep your loved ones safe<br>
              © ${new Date().getFullYear()} SafeTrack Plus III. All rights reserved.
            </p>
          </body>
          </html>
        `,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to send email: ${error}`);
    }

    const result = await response.json();
    console.log("Referral bonus email sent successfully:", result);

    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-referral-bonus-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
