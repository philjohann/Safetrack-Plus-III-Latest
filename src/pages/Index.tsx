import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { HeroSection } from '@/components/HeroSection';
import { FeaturesSection } from '@/components/FeaturesSection';
import { PricingSection } from '@/components/PricingSection';
import { TrackerInstallSection } from '@/components/TrackerInstallSection';
import { ContactButtons } from '@/components/ContactButtons';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const Index = () => {
  return (
    <div className="min-h-screen overflow-x-hidden w-full max-w-full">
      <Header />
      <main className="overflow-x-hidden">
        <HeroSection />
        <FeaturesSection />
        <TrackerInstallSection />
        <PricingSection />
        
        {/* CTA Section */}
        <section className="section-padding bg-gradient-hero relative overflow-hidden">
          {/* Background effects - hidden on mobile */}
          <div className="absolute inset-0 pointer-events-none hidden md:block">
            <div className="blob w-[300px] lg:w-[400px] h-[300px] lg:h-[400px] bg-accent/20 top-0 left-1/4" />
            <div className="blob w-[350px] lg:w-[500px] h-[350px] lg:h-[500px] bg-primary/20 bottom-0 right-1/4" />
          </div>
          
          {/* Grid pattern */}
          <div 
            className="absolute inset-0 opacity-[0.02]" 
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M0 0h1v1H0V0zm39 0h1v1h-1V0zM0 39h1v1H0v-1zm39 0h1v1h-1v-1z'/%3E%3C/g%3E%3C/svg%3E")`
            }}
          />
          
          <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-display font-bold text-primary-foreground mb-3 sm:mb-5 animate-slide-up max-w-2xl mx-auto leading-tight px-2">
              Ready to Keep Your Family Safe?
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-primary-foreground/75 mb-6 sm:mb-8 max-w-md mx-auto leading-relaxed animate-slide-up stagger-1 px-4">
              Join thousands of families using SafeTrack Plus III for peace of mind.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8 sm:mb-10 animate-slide-up stagger-2 px-4">
              <Button 
                variant="accent" 
                size="lg" 
                className="w-full sm:w-auto min-w-[160px] gap-2 shadow-glow-accent text-sm sm:text-base" 
                asChild
              >
                <Link to="/signup">
                  Start Free Trial
                  <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
                </Link>
              </Button>
            </div>
            
            <div className="flex justify-center animate-fade-in stagger-3">
              <ContactButtons />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;