import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Link } from 'react-router-dom';

const pricingFeatures = [
  'Track up to 16 phone numbers',
  'Real-time GPS location updates',
  'Customizable geofence alerts',
  'Location history access',
  'WhatsApp & Messenger support',
  'E-wallet top-up (GCash, GoTyme)',
];

export function PricingSection() {
  return (
    <section className="section-padding bg-muted/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-3 sm:mb-5">
            Simple, <span className="text-gradient">Transparent</span> Pricing
          </h2>
          <p className="text-sm sm:text-base lg:text-lg text-muted-foreground">
            No monthly fees. Pay only for what you use.
          </p>
        </div>

        <div className="max-w-md mx-auto px-2 sm:px-0">
          <Card variant="gradient" className="relative overflow-hidden">
            {/* Popular badge */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
              <span className="px-2.5 py-1 text-[10px] sm:text-xs font-semibold rounded-full bg-accent text-accent-foreground">
                Pay-Per-Use
              </span>
            </div>

            <CardHeader className="text-center pb-5 sm:pb-6 pt-7 sm:pt-8 px-4 sm:px-6">
              <CardTitle className="text-lg sm:text-xl lg:text-2xl">Location Inquiry</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Per tracked phone number</CardDescription>
              <div className="mt-4 sm:mt-5">
                <span className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold">₱0.99</span>
                <span className="text-muted-foreground ml-1.5 text-xs sm:text-sm lg:text-base">/ inquiry</span>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 sm:space-y-5 px-4 sm:px-6 pb-6 sm:pb-8">
              <ul className="space-y-2 sm:space-y-2.5">
                {pricingFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5">
                    <div className="h-4 w-4 sm:h-5 sm:w-5 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
                      <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-success" />
                    </div>
                    <span className="text-xs sm:text-sm lg:text-base">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-border">
                <div className="flex items-center justify-between text-xs sm:text-sm lg:text-base mb-4">
                  <span className="text-muted-foreground">Maximum stored balance</span>
                  <span className="font-semibold">₱200</span>
                </div>
                <Button variant="hero" className="w-full" size="lg" asChild>
                  <Link to="/signup">Get Started Now</Link>
                </Button>
              </div>

              <p className="text-[10px] sm:text-xs lg:text-sm text-center text-muted-foreground">
                Top up via GCash, GoTyme, or QR code
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Referral bonus */}
        <div className="mt-8 sm:mt-10 lg:mt-12 text-center px-2">
          <Card variant="glass" className="inline-block w-full max-w-xs sm:max-w-sm px-4 sm:px-6 py-4 sm:py-5">
            <div className="flex items-center justify-center gap-4 sm:gap-6">
              <div className="text-center">
                <p className="text-[10px] sm:text-xs lg:text-sm text-muted-foreground mb-0.5 sm:mb-1">You Earn</p>
                <p className="text-lg sm:text-xl lg:text-2xl font-display font-bold text-accent">₱15</p>
                <p className="text-[9px] sm:text-[10px] lg:text-xs text-muted-foreground">per referral (max 30)</p>
              </div>
              <div className="h-8 sm:h-10 lg:h-12 w-px bg-border" />
              <div className="text-center">
                <p className="text-[10px] sm:text-xs lg:text-sm text-muted-foreground mb-0.5 sm:mb-1">Friend Gets</p>
                <p className="text-lg sm:text-xl lg:text-2xl font-display font-bold text-primary">₱100</p>
                <p className="text-[9px] sm:text-[10px] lg:text-xs text-muted-foreground">signup bonus</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
