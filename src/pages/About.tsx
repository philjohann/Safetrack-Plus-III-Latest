import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Shield, Users, Heart, Globe } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

const values = [
  {
    icon: Shield,
    title: "Safety First",
    description: "We believe everyone deserves peace of mind knowing their loved ones, teams and co-workers are safe."
  },
  {
    icon: Users,
    title: "Family-Focused",
    description: "Built by families, for families. We understand your need to stay connected."
  },
  {
    icon: Heart,
    title: "Affordable Care",
    description: "Safety shouldn't be expensive. Our pay-per-use model keeps costs low."
  },
  {
    icon: Globe,
    title: "Always Available",
    description: "24/7 tracking and support to ensure you're never left wondering."
  },
];

const About = () => {
  return (
    <div className="min-h-screen">
      <Header />
      
      <main className="pt-24">
        {/* Hero */}
        <section className="py-24 bg-gradient-hero relative overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/20 rounded-full blur-3xl" />
          </div>
          
          <div className="container relative mx-auto px-4 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-display font-bold text-primary-foreground mb-6">
              About SafeTrack Plus III
            </h1>
            <p className="text-xl text-primary-foreground/80 max-w-2xl mx-auto">
              We're on a mission to give families and teams the tools they need to stay connected and safe, wherever they are.
            </p>
          </div>
        </section>

        {/* Story */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-display font-bold mb-6">
                  Born from a Parent's <span className="text-gradient">Worry</span>
                </h2>
                <div className="space-y-4 text-muted-foreground">
                  <p>
                    SafeTrack Plus III was created by parents who understand the anxiety of not knowing where their children are. That moment when your student doesn't arrive home on time, or when a family member ventures into an unfamiliar area.
                  </p>
                  <p>
                    We built this app to give families peace of mind without breaking the bank. Our pay-per-use model means you only pay when you need to check on someone – making safety accessible to everyone.
                  </p>
                  <p>
                    Today, SafeTrack Plus III serves thousands of Filipino families, helping parents keep track of students, employers monitor field teams, and tour operators ensure their groups stay together.
                  </p>
                </div>
              </div>
              
              <div className="relative">
                <div className="aspect-square rounded-3xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-6xl font-display font-bold text-gradient">10K+</p>
                    <p className="text-xl text-muted-foreground mt-2">Families Protected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="py-24 bg-muted/30">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl sm:text-4xl font-display font-bold mb-4">
                Our Core Values
              </h2>
              <p className="text-muted-foreground text-lg">
                These principles guide everything we do at SafeTrack Plus III.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {values.map((value, index) => (
                <Card key={value.title} variant="gradient" className="text-center animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                  <CardContent className="pt-8 pb-6">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-4">
                      <value.icon className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="font-display font-bold text-lg mb-2">{value.title}</h3>
                    <p className="text-sm text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-display font-bold mb-4">
              Join Our Growing Family
            </h2>
            <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
              Start protecting your loved ones today with SafeTrack Plus III.
            </p>
            <Button variant="hero" size="xl" asChild>
              <Link to="/signup">Get Started Free</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
