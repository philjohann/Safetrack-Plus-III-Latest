import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PricingSection } from '@/components/PricingSection';
import { Check, HelpCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    question: "How does the pay-per-use model work?",
    answer: "You store a balance in your account (up to ₱200) and each time you request a location update for a tracked device, ₱0.99 is deducted from your balance. No monthly fees or subscriptions required."
  },
  {
    question: "What payment methods do you accept?",
    answer: "We accept GCash, GoTyme, and QR code payments. You can also link your preferred e-wallet for quick top-ups."
  },
  {
    question: "How does the referral program work?",
    answer: "Share your unique referral code with friends. When they sign up, you earn ₱15 credits, and they will receive ₱100 in sign-up bonus credits usable in the app. You can refer up to a maximum of 30 people."
  },
  {
    question: "What is a geofence alert?",
    answer: "A geofence is a virtual boundary you set around a location (like home or school). When a tracked device crosses this boundary, you receive an instant notification."
  },
  {
    question: "How many devices can I track?",
    answer: "Each account can track up to 16 registered phone numbers. This is perfect for families, tour groups, or small teams."
  },
  {
    question: "Is my data secure?",
    answer: "Yes, we use industry-standard encryption to protect all location data. Only you can see the locations of your tracked devices."
  },
];

const Pricing = () => {
  return (
    <div className="min-h-screen">
      <Header />
      
      <main className="pt-24">
        <PricingSection />

        {/* FAQ Section */}
        <section className="py-24 bg-background">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
                <HelpCircle className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-primary">FAQ</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-muted-foreground text-lg">
                Everything you need to know about SafeTrack Plus III
              </p>
            </div>

            <div className="max-w-2xl mx-auto">
              <Accordion type="single" collapsible className="space-y-4">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="border rounded-xl px-6 bg-card">
                    <AccordionTrigger className="text-left font-semibold hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
