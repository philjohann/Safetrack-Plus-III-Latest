import { Smartphone, Download, Shield, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export function TrackerInstallSection() {
  const navigate = useNavigate();
  
  return (
    <section className="section-padding bg-card relative overflow-hidden">
      <div className="absolute inset-0 opacity-10 pointer-events-none hidden sm:block">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 sm:w-64 md:w-80 lg:w-96 h-48 sm:h-64 md:h-80 lg:h-96 bg-primary rounded-full blur-3xl" />
      </div>
      
      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6 lg:gap-12 items-center">
            {/* Left - Content */}
            <div className="text-center md:text-left order-2 md:order-1">
              <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-medium mb-4 sm:mb-5">
                <Smartphone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                For Tracked Phones
              </div>
              
              <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-display font-bold mb-3 sm:mb-4">
                Install SafeTrack on <span className="text-primary">Their Phone</span>
              </h2>
              
              <p className="text-xs sm:text-sm md:text-base lg:text-lg text-muted-foreground mb-4 sm:mb-5 leading-relaxed">
                To track a family member, friend, team, co-workers, etc, install the SafeTrack locator app on their phone. It runs quietly in the background and shares location when requested.
              </p>
              
              <div className="space-y-2 sm:space-y-2.5 mb-5 sm:mb-6">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm lg:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                    <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-success" />
                  </div>
                  <span>Secure & private location sharing</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs sm:text-sm lg:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                  </div>
                  <span>On-demand location updates</span>
                </div>
                <div className="flex items-center gap-2.5 text-xs sm:text-sm lg:text-base">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                    <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-accent" />
                  </div>
                  <span>No app store needed - install from browser</span>
                </div>
              </div>
              
              <Button size="default" className="w-full sm:w-auto text-sm sm:text-base" onClick={() => navigate('/install-tracker')}>
                <Smartphone className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                Install Tracker App
              </Button>
            </div>
            
            {/* Right - Phone Mockup */}
            <div className="flex justify-center order-1 md:order-2 mb-4 md:mb-0">
              <div className="relative">
                {/* Phone Frame */}
                <div className="w-36 sm:w-44 md:w-52 lg:w-64 h-[280px] sm:h-[340px] md:h-[400px] lg:h-[500px] bg-gradient-to-b from-muted to-muted/50 rounded-[1.5rem] sm:rounded-[2rem] md:rounded-[2.5rem] lg:rounded-[3rem] p-2 sm:p-2.5 lg:p-3 shadow-2xl">
                  <div className="w-full h-full bg-background rounded-[1.25rem] sm:rounded-[1.5rem] md:rounded-[2rem] lg:rounded-[2.5rem] overflow-hidden relative">
                    {/* Status Bar */}
                    <div className="h-5 sm:h-6 lg:h-8 bg-card flex items-center justify-center">
                      <div className="w-12 sm:w-14 md:w-16 lg:w-20 h-3 sm:h-3.5 md:h-4 lg:h-5 bg-muted rounded-full" />
                    </div>
                    
                    {/* App Content */}
                    <div className="p-2.5 sm:p-3 lg:p-4 space-y-2 sm:space-y-3 lg:space-y-4">
                      <div className="text-center py-3 sm:py-4 lg:py-6">
                        <div className="w-10 sm:w-12 md:w-14 lg:w-16 h-10 sm:h-12 md:h-14 lg:h-16 mx-auto rounded-lg sm:rounded-xl lg:rounded-2xl bg-gradient-primary flex items-center justify-center mb-2 sm:mb-2.5 lg:mb-3">
                          <MapPin className="h-5 sm:h-6 md:h-7 lg:h-8 w-5 sm:w-6 md:w-7 lg:w-8 text-primary-foreground" />
                        </div>
                        <h3 className="font-display font-bold text-sm sm:text-base lg:text-lg">SafeTrack</h3>
                        <p className="text-[8px] sm:text-[9px] md:text-[10px] lg:text-xs text-muted-foreground">Location Sharing</p>
                      </div>
                      
                      <div className="space-y-1.5 sm:space-y-2 lg:space-y-3">
                        <div className="h-2 sm:h-2.5 lg:h-3 bg-muted rounded-full w-full" />
                        <div className="h-2 sm:h-2.5 lg:h-3 bg-muted rounded-full w-3/4" />
                        <div className="h-2 sm:h-2.5 lg:h-3 bg-muted rounded-full w-5/6" />
                      </div>
                      
                      <div className="pt-2 sm:pt-3 lg:pt-4">
                        <div className="h-8 sm:h-9 md:h-10 lg:h-12 bg-primary rounded-md sm:rounded-lg lg:rounded-xl flex items-center justify-center">
                          <span className="text-primary-foreground text-[10px] sm:text-xs lg:text-sm font-medium">Share Location</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-center gap-1.5 pt-1 sm:pt-2">
                        <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-success animate-pulse" />
                        <span className="text-[8px] sm:text-[10px] lg:text-xs text-muted-foreground">Connected</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Decorative Elements - hidden on smallest screens */}
                <div className="absolute -top-3 -right-3 sm:-top-4 sm:-right-4 w-12 sm:w-16 md:w-20 lg:w-24 h-12 sm:h-16 md:h-20 lg:h-24 bg-primary/20 rounded-full blur-2xl pointer-events-none hidden sm:block" />
                <div className="absolute -bottom-3 -left-3 sm:-bottom-4 sm:-left-4 w-16 sm:w-20 md:w-24 lg:w-32 h-16 sm:h-20 md:h-24 lg:h-32 bg-accent/20 rounded-full blur-2xl pointer-events-none hidden sm:block" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
