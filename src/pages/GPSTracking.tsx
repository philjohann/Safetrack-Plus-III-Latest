import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MapPin, Users, Shield, Zap, CheckCircle, ArrowRight } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const GPSTracking = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-24 pb-16 overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-background to-accent/10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-accent/20 via-transparent to-transparent" />
        
        {/* Subtle GPS/Map Background Graphics */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Grid pattern */}
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: `
              linear-gradient(to right, currentColor 1px, transparent 1px),
              linear-gradient(to bottom, currentColor 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }} />
          
          {/* Concentric circles representing tracking range */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px]">
            <div className="absolute inset-0 border border-accent/5 rounded-full animate-pulse" style={{ animationDuration: '4s' }} />
            <div className="absolute inset-[15%] border border-accent/8 rounded-full animate-pulse" style={{ animationDuration: '3.5s' }} />
            <div className="absolute inset-[30%] border border-accent/10 rounded-full animate-pulse" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-[45%] border border-primary/8 rounded-full animate-pulse" style={{ animationDuration: '2.5s' }} />
          </div>
          
          {/* Floating phone/device dots representing the 16 devices */}
          {[...Array(16)].map((_, i) => {
            const angle = (i / 16) * 360;
            const radius = 25 + (i % 3) * 10;
            const x = 50 + radius * Math.cos((angle * Math.PI) / 180);
            const y = 50 + radius * Math.sin((angle * Math.PI) / 180);
            const delay = i * 0.2;
            return (
              <div
                key={i}
                className="absolute w-2 h-2 rounded-full bg-accent/20 animate-pulse"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  animationDelay: `${delay}s`,
                  animationDuration: '2s'
                }}
              />
            );
          })}
          
          {/* Connection lines radiating from center */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.04]" viewBox="0 0 100 100" preserveAspectRatio="none">
            {[...Array(8)].map((_, i) => {
              const angle = (i / 8) * 360;
              const x2 = 50 + 45 * Math.cos((angle * Math.PI) / 180);
              const y2 = 50 + 45 * Math.sin((angle * Math.PI) / 180);
              return (
                <line
                  key={i}
                  x1="50"
                  y1="50"
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth="0.2"
                  strokeDasharray="2,2"
                />
              );
            })}
          </svg>
          
          {/* Subtle map pin icons scattered */}
          <MapPin className="absolute top-[20%] left-[15%] w-6 h-6 text-accent/10" />
          <MapPin className="absolute top-[30%] right-[20%] w-4 h-4 text-primary/10" />
          <MapPin className="absolute bottom-[25%] left-[25%] w-5 h-5 text-accent/8" />
          <MapPin className="absolute top-[40%] right-[10%] w-4 h-4 text-primary/8" />
          <MapPin className="absolute bottom-[35%] right-[30%] w-6 h-6 text-accent/5" />
        </div>
        
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-4 py-2 mb-6">
              <MapPin className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Real-Time GPS Technology</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-6 leading-tight">
              Track <span className="text-accent">16 Phones</span> Simultaneously<br />
              <span className="text-primary">In Real-Time</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8 leading-relaxed">
              Experience the power of enterprise-grade GPS tracking designed for families and teams. 
              Monitor everyone you care about from a single, intuitive dashboard.
            </p>
            
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/signup">
                <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                  Start Tracking Now
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button size="lg" variant="outline" className="border-primary/30 hover:bg-primary/10">
                  View Pricing
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            
            {/* The Power of Multi-Device Tracking */}
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-accent/60 flex items-center justify-center">
                  <Users className="w-6 h-6 text-accent-foreground" />
                </div>
                <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground">
                  The Power of Multi-Device Tracking
                </h2>
              </div>
              
              <div className="prose prose-lg max-w-none">
                <p className="text-muted-foreground leading-relaxed mb-6">
                  Imagine having complete visibility over your entire family or team—all from a single screen. 
                  SafeTrack Plus III revolutionizes personal safety by enabling you to monitor <strong className="text-foreground">up to 16 registered phone numbers simultaneously</strong>, 
                  each with pinpoint GPS accuracy updating in real-time. Whether you're a parent keeping tabs on your children's school commutes, 
                  a team leader coordinating field operations, or a caregiver monitoring elderly family members, our platform delivers 
                  <strong className="text-foreground"> enterprise-level tracking capabilities</strong> at a fraction of the cost.
                </p>
                
                <p className="text-muted-foreground leading-relaxed">
                  Unlike basic location-sharing apps that limit you to just a few contacts, SafeTrack Plus III was engineered from the ground up 
                  to handle the demands of modern families and dynamic teams. Our <strong className="text-foreground">multi-device architecture</strong> ensures 
                  that tracking 16 phones is just as seamless and responsive as tracking one. Each device appears on your interactive map with 
                  distinct identifiers, real-time battery status, and customizable geofence zones—giving you the comprehensive oversight you need 
                  without the complexity you don't.
                </p>
              </div>
            </div>

            {/* Key Benefits Grid */}
            <div className="grid md:grid-cols-2 gap-6 mb-16">
              {[
                {
                  icon: Zap,
                  title: "Instant Location Updates",
                  description: "GPS coordinates refresh in real-time, ensuring you always see the most current position of every tracked device."
                },
                {
                  icon: Shield,
                  title: "Privacy-First Design",
                  description: "Each tracked individual maintains control. Transparent, consensual tracking builds trust within families and teams."
                },
                {
                  icon: Users,
                  title: "16-Device Capacity",
                  description: "Perfect for large families, school groups, corporate teams, or tour groups requiring coordinated monitoring."
                },
                {
                  icon: MapPin,
                  title: "Custom Geofence Alerts",
                  description: "Set safe zones for each device and receive instant notifications when boundaries are crossed."
                }
              ].map((benefit, index) => (
                <div key={index} className="bg-card border border-border/50 rounded-2xl p-6 hover:border-accent/30 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <benefit.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{benefit.title}</h3>
                  <p className="text-muted-foreground text-sm">{benefit.description}</p>
                </div>
              ))}
            </div>

            {/* Why This Matters */}
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary-foreground" />
                </div>
                <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground">
                  Why Simultaneous Tracking Changes Everything
                </h2>
              </div>
              
              <div className="prose prose-lg max-w-none">
                <p className="text-muted-foreground leading-relaxed mb-6">
                  The ability to track 16 phones at once isn't just a feature—it's a <strong className="text-foreground">paradigm shift in personal safety technology</strong>. 
                  Consider the peace of mind knowing that during a family road trip, you can see every vehicle's position at a glance. 
                  Or during a company retreat, instantly verify that all team members have arrived safely at the destination. 
                  For schools and educational tours, coordinators can ensure no student is left behind—all without juggling multiple apps or services.
                </p>
                
                <p className="text-muted-foreground leading-relaxed">
                  Our platform consolidates what would otherwise require <strong className="text-foreground">multiple subscriptions, apps, and complicated setups</strong> into 
                  one elegant solution. The result? Less time managing technology and more time focusing on what matters: the safety and 
                  well-being of the people you care about. With SafeTrack Plus III, you're not just getting a tracking app—you're gaining 
                  a <strong className="text-foreground">comprehensive safety ecosystem</strong> that scales with your needs, from a family of four to a team of sixteen and beyond.
                </p>
              </div>
            </div>

            {/* Feature Checklist */}
            <div className="bg-gradient-to-br from-accent/10 to-primary/10 border border-accent/20 rounded-2xl p-8 mb-16">
              <h3 className="text-xl font-display font-bold text-foreground mb-6 text-center">
                What You Get with Real-Time GPS Tracking
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  "Track up to 16 devices simultaneously",
                  "Real-time location updates every few seconds",
                  "Interactive map with all devices visible",
                  "Individual device battery monitoring",
                  "Custom geofence zones per device",
                  "Instant entry/exit notifications",
                  "Location history and playback",
                  "Cross-platform compatibility"
                ].map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-accent flex-shrink-0" />
                    <span className="text-foreground text-sm">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA Section */}
            <div className="text-center">
              <h3 className="text-2xl md:text-3xl font-display font-bold text-foreground mb-4">
                Ready to Experience the Difference?
              </h3>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                Join thousands of families and teams who trust SafeTrack Plus III for their safety and coordination needs.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <Link to="/signup">
                  <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                    Get Started Today
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/about">
                  <Button size="lg" variant="outline" className="border-primary/30 hover:bg-primary/10">
                    Learn More About Us
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default GPSTracking;
