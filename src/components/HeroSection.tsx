import { MapPin, Shield, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
export function HeroSection() {
  return <section className="relative min-h-screen flex items-center overflow-hidden pt-16 sm:pt-20 lg:pt-24">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-hero" />
      
      {/* Animated blobs - hidden on mobile for performance */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none hidden md:block">
        <div className="blob w-[400px] lg:w-[600px] h-[400px] lg:h-[600px] bg-primary/15 top-1/4 -left-32 animate-pulse-slow" />
        <div className="blob w-[350px] lg:w-[500px] h-[350px] lg:h-[500px] bg-accent/15 bottom-1/4 -right-20 animate-pulse-slow" style={{
        animationDelay: '2s'
      }} />
        <div className="blob w-[300px] h-[300px] bg-primary/10 top-3/4 left-1/3 animate-pulse-slow hidden lg:block" style={{
        animationDelay: '4s'
      }} />
      </div>

      {/* Grid pattern */}
      <div className="absolute inset-0 opacity-[0.03]" style={{
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
    }} />

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          {/* Content */}
          <div className="text-center lg:text-left space-y-5 sm:space-y-6 lg:space-y-8 animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
              <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
              <span className="text-xs sm:text-sm font-semibold text-white">Trusted by 10,000+ families</span>
            </div>

            {/* Headline */}
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-display font-bold text-white leading-[1.15] tracking-tight">
              Know Where Your{' '}
              <span className="relative inline-block">
                <span className="relative z-10 text-accent">Loved Ones</span>
                <span className="absolute -bottom-0.5 sm:-bottom-1 left-0 right-0 h-2 sm:h-3 bg-accent/25 -skew-x-3 rounded-sm" />
              </span>{' '}
              Are, Always.
            </h1>

            {/* Subheadline */}
            <p className="text-sm sm:text-base md:text-lg text-white/80 max-w-lg mx-auto lg:mx-0 leading-relaxed px-2 sm:px-0">
              <Link to="/gps-tracking" className="text-accent hover:text-accent/80 underline underline-offset-2 transition-colors font-medium">Real-time GPS tracking</Link> for families, students, co-workers and teams. Get instant alerts when they leave safe zones. Peace of mind starts at just ₱0.99 per inquiry.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-1 sm:pt-2 px-4 sm:px-0">
              <Button variant="accent" size="default" className="w-full sm:w-auto min-w-[140px] shadow-glow-accent text-sm sm:text-base font-bold" asChild>
                <Link to="/signup">Start Free Trial</Link>
              </Button>
              <Button variant="glass" size="default" className="w-full sm:w-auto min-w-[140px] text-white border-white/30 hover:bg-white/15 font-semibold text-sm sm:text-base" asChild>
                <Link to="/about" className="text-teal-500">Learn More</Link>
              </Button>
            </div>

            {/* Mobile Phone Mockup with Animated Map */}
            <div className="lg:hidden mt-6 sm:mt-8 animate-scale-in">
              <div className="relative mx-auto max-w-[300px] sm:max-w-[340px]">
                {/* Phone frame */}
                <div className="rounded-[1.75rem] sm:rounded-[2rem] bg-gradient-to-br from-card/95 to-card/75 backdrop-blur-xl border border-white/15 shadow-2xl p-3 sm:p-4">
                  <div className="rounded-[1.25rem] sm:rounded-[1.5rem] overflow-hidden aspect-[4/5]">
                    {/* Map area */}
                    <div className="relative h-full bg-[hsl(210,22%,13%)]">
                      {/* Dot pattern */}
                      <div className="absolute inset-0 opacity-20" style={{
                        backgroundImage: `radial-gradient(circle at 2px 2px, hsl(var(--primary)) 1px, transparent 0)`,
                        backgroundSize: '20px 20px'
                      }} />
                      
                      {/* Location markers */}
                      <div className="absolute top-[20%] left-[30%]">
                        <div className="map-marker w-3 h-3 sm:w-4 sm:h-4" />
                        <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-card shadow-md text-[10px] sm:text-xs font-medium whitespace-nowrap">
                          Maria
                        </div>
                      </div>
                      <div className="absolute top-[45%] right-[20%]">
                        <div className="map-marker w-3 h-3 sm:w-4 sm:h-4 bg-success" style={{ animationDelay: '1s' }} />
                        <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-card shadow-md text-[10px] sm:text-xs font-medium whitespace-nowrap">
                          Juan
                        </div>
                      </div>
                      <div className="absolute bottom-[25%] left-[55%]">
                        <div className="map-marker w-3 h-3 sm:w-4 sm:h-4 bg-accent" style={{ animationDelay: '2s' }} />
                        <div className="absolute -top-6 sm:-top-7 left-1/2 -translate-x-1/2 px-2 py-1 rounded-md bg-card shadow-md text-[10px] sm:text-xs font-medium whitespace-nowrap">
                          Ana
                        </div>
                      </div>
                      
                      {/* Geofence circle */}
                      <div className="absolute top-[20%] left-[30%] w-16 h-16 sm:w-20 sm:h-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-primary/40 animate-pulse-slow" />
                      
                      {/* Mobile floating notification */}
                      <div className="absolute bottom-3 left-3 right-3 p-2.5 sm:p-3 rounded-xl bg-card/95 backdrop-blur-md shadow-lg border border-white/10 animate-slide-up" style={{ animationDelay: '0.5s' }}>
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-success/15 flex items-center justify-center flex-shrink-0">
                            <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-success" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate">Location Updated</p>
                            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Maria • Just now</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Floating alert badge */}
                <div className="absolute -top-2 -right-2 sm:-top-3 sm:-right-3 p-2 sm:p-2.5 rounded-xl bg-card/95 backdrop-blur-md shadow-lg border border-white/10 animate-bounce-subtle" style={{ animationDelay: '0.8s' }}>
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-md bg-warning/15 flex items-center justify-center flex-shrink-0">
                      <Bell className="h-3 w-3 sm:h-4 sm:w-4 text-warning" />
                    </div>
                    <span className="text-[10px] sm:text-xs font-medium text-foreground pr-1">Alert!</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 lg:gap-8 pt-5 sm:pt-8 border-t border-white/15 mx-2 sm:mx-0">
              {[{
              value: '₱0.99',
              label: 'Per Inquiry'
            }, {
              value: '16',
              label: 'Max Devices'
            }, {
              value: '24/7',
              label: 'Monitoring'
            }].map((stat, index) => <div key={stat.label} className="text-center lg:text-left animate-fade-in" style={{
              animationDelay: `${0.6 + index * 0.1}s`
            }}>
                  <div className="text-base sm:text-xl md:text-2xl lg:text-3xl font-display font-bold text-accent mb-0.5">
                    {stat.value}
                  </div>
                  <div className="text-[9px] sm:text-xs md:text-sm text-white/60 leading-tight">
                    {stat.label}
                  </div>
                </div>)}
            </div>
          </div>

          {/* Visual - Phone mockup */}
          <div className="relative hidden lg:block animate-float">
            <div className="relative w-full aspect-square max-w-[480px] mx-auto">
              {/* Phone mockup with map */}
              <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-card/95 to-card/75 backdrop-blur-xl border border-primary-foreground/15 shadow-2xl p-5">
                <div className="h-full rounded-[2rem] bg-gradient-to-b from-primary/5 to-primary/10 overflow-hidden">
                  {/* Map placeholder */}
                  <div className="relative h-full bg-[hsl(210,22%,13%)] flex items-center justify-center">
                    <div className="absolute inset-0 opacity-20" style={{
                    backgroundImage: `radial-gradient(circle at 2px 2px, hsl(var(--primary)) 1px, transparent 0)`,
                    backgroundSize: '28px 28px'
                  }} />
                    
                    {/* Location markers */}
                    <div className="absolute top-1/4 left-1/3">
                      <div className="map-marker" />
                      <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-card shadow-md text-xs font-medium whitespace-nowrap">
                        Maria
                      </div>
                    </div>
                    <div className="absolute top-1/2 right-1/4">
                      <div className="map-marker bg-success" style={{
                      animationDelay: '1s'
                    }} />
                      <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-card shadow-md text-xs font-medium whitespace-nowrap">
                        Juan
                      </div>
                    </div>
                    <div className="absolute bottom-1/3 left-1/2">
                      <div className="map-marker bg-accent" style={{
                      animationDelay: '2s'
                    }} />
                      <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-card shadow-md text-xs font-medium whitespace-nowrap">
                        Ana
                      </div>
                    </div>
                    
                    {/* Geofence circle */}
                    <div className="absolute top-1/4 left-1/3 w-28 h-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-primary/40 animate-pulse-slow" />
                  </div>
                </div>
              </div>

              {/* Floating notification cards */}
              <div className="absolute -right-3 xl:-right-6 top-1/4 p-4 rounded-2xl glass-strong shadow-xl animate-slide-in-right max-w-[200px]" style={{
              animationDelay: '0.4s'
            }}>
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-success/15 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-success" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">Location Updated</p>
                    <p className="text-xs text-muted-foreground truncate">Maria • Just now</p>
                  </div>
                </div>
              </div>

              <div className="absolute -left-3 xl:-left-6 bottom-1/4 p-4 rounded-2xl glass-strong shadow-xl animate-slide-in-right max-w-[200px]" style={{
              animationDelay: '0.7s'
            }}>
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-warning/15 flex items-center justify-center flex-shrink-0">
                    <Bell className="h-5 w-5 text-warning" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">Geofence Alert</p>
                    <p className="text-xs text-muted-foreground truncate">Juan left safe zone</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>;
}