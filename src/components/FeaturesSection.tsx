import { MapPin, Shield, Bell, Users, Wallet, Share2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const features = [
  {
    icon: MapPin,
    title: 'Real-Time GPS Tracking',
    description: 'Track up to 16 registered phone numbers with precise GPS location updates.',
    gradient: 'from-primary/20 to-primary/5',
  },
  {
    icon: Shield,
    title: 'Geofence Alerts',
    description: 'Set safe zones in kilometers and receive instant alerts when boundaries are crossed.',
    gradient: 'from-success/20 to-success/5',
  },
  {
    icon: Bell,
    title: 'Instant Notifications',
    description: 'Get push notifications for location updates and geofence violations.',
    gradient: 'from-accent/20 to-accent/5',
  },
  {
    icon: Users,
    title: 'Family & Teams',
    description: 'Perfect for parents tracking students, tour groups, and co-workers.',
    gradient: 'from-primary/20 to-primary/5',
  },
  {
    icon: Wallet,
    title: 'Pay-Per-Use',
    description: 'Only ₱0.99 per location inquiry. Store up to ₱200 in your account.',
    gradient: 'from-success/20 to-success/5',
  },
  {
    icon: Share2,
    title: 'Easy Sharing',
    description: 'Share your referral code with friends and family. Earn ₱15 in credits, new signups get ₱100.',
    gradient: 'from-accent/20 to-accent/5',
  },
];

export function FeaturesSection() {
  return (
    <section className="section-padding bg-gradient-subtle relative overflow-hidden">
      {/* Background decoration - hidden on small screens */}
      <div className="absolute inset-0 pointer-events-none hidden md:block">
        <div className="blob w-[300px] lg:w-[400px] h-[300px] lg:h-[400px] bg-primary/5 -top-32 lg:-top-48 -right-32 lg:-right-48" />
        <div className="blob w-[200px] lg:w-[300px] h-[200px] lg:h-[300px] bg-accent/5 -bottom-20 lg:-bottom-32 -left-20 lg:-left-32" />
      </div>

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 lg:mb-20 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold mb-3 sm:mb-5 animate-slide-up">
            Everything You Need for{' '}
            <span className="text-gradient">Peace of Mind</span>
          </h2>
          <p className="text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed animate-slide-up stagger-1">
            SafeTrack Plus III combines powerful tracking features with an affordable pay-per-use model.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {features.map((feature, index) => (
            <Card
              key={feature.title}
              variant="gradient"
              className="group card-interactive cursor-default animate-slide-up"
              style={{ animationDelay: `${0.1 + index * 0.08}s` }}
            >
              <CardContent className="p-5 sm:p-6 lg:p-7">
                {/* Icon */}
                <div 
                  className={`h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 sm:mb-5 group-hover:scale-105 transition-transform duration-300`}
                >
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg sm:rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
                    <feature.icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary-foreground" />
                  </div>
                </div>
                
                {/* Content */}
                <h3 className="font-display font-bold text-base sm:text-lg lg:text-xl mb-2 group-hover:text-primary transition-colors">
                  {feature.title}
                </h3>
                <p className="text-xs sm:text-sm lg:text-base text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
