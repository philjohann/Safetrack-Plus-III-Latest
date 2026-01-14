import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, HelpCircle, MapPin, CreditCard, Users, Smartphone, Shield, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ContactFormModal } from '@/components/ContactFormModal';
const faqCategories = [
  {
    id: 'tracking',
    title: 'Tracking Service',
    icon: MapPin,
    color: 'text-emerald-500',
    questions: [
      {
        q: 'How does SafeTrack Plus III work?',
        a: 'SafeTrack Plus III uses GPS technology to track registered devices in real-time. You add a device to your dashboard, share the registration link with the person to be tracked, and they install our tracker app on their phone. Once installed, you can view their location on a live map anytime.'
      },
      {
        q: 'How accurate is the location tracking?',
        a: 'Location accuracy depends on the tracked device\'s GPS capabilities and environmental factors. Under optimal conditions (clear sky, good signal), accuracy is typically within 5-10 meters. Indoor locations or areas with poor signal may have reduced accuracy.'
      },
      {
        q: 'Can I track someone without their knowledge?',
        a: 'No. SafeTrack Plus III requires the tracked person to install our tracker app on their device, which means they must consent to being tracked. Unauthorized tracking is prohibited by our Terms of Service and may violate privacy laws.'
      },
      {
        q: 'How often does the location update?',
        a: 'The tracker app sends location updates every minute or whenever there\'s a significant position change. Real-time updates appear instantly on your dashboard map when the tracked device has an active internet connection.'
      },
      {
        q: 'What is location history and how long is it stored?',
        a: 'Location history shows the movement trail of a tracked device over time. We retain location history for 24 hours, allowing you to see where the device has been throughout the day. Older data is automatically deleted for privacy.'
      },
      {
        q: 'Does tracking work when the phone is offline?',
        a: 'The tracker app requires an internet connection to transmit location data. If the phone goes offline, tracking pauses and resumes automatically when connectivity is restored. The last known location remains visible on your dashboard.'
      }
    ]
  },
  {
    id: 'geofencing',
    title: 'Geofencing & Alerts',
    icon: Shield,
    color: 'text-purple-500',
    questions: [
      {
        q: 'What is geofencing?',
        a: 'Geofencing creates a virtual boundary around a specific location. When a tracked device enters or exits this boundary, you receive an alert. This is useful for monitoring if family members arrive at school, leave work, or stray from expected areas.'
      },
      {
        q: 'How do I set up a geofence?',
        a: 'Click on any tracked device, then tap the Settings button. Enable geofencing, set the center point (usually the device\'s current location), and adjust the radius from 100 meters to 10 kilometers. Save your settings to activate the geofence.'
      },
      {
        q: 'Can I customize geofence alert sounds?',
        a: 'Yes! Each device can have its own notification settings. You can choose from 7 different alert tones, adjust the volume (10-100%), and set the alert duration (3-30 seconds). Use the "Test Full Alert" button to preview your settings.'
      },
      {
        q: 'Will I receive alerts even when the app is closed?',
        a: 'Yes, geofence breach alerts are sent as browser notifications. Make sure you\'ve enabled notifications in your browser settings. For the best experience, we recommend adding SafeTrack Plus III to your home screen as a PWA.'
      }
    ]
  },
  {
    id: 'pricing',
    title: 'Pricing & Payments',
    icon: CreditCard,
    color: 'text-amber-500',
    questions: [
      {
        q: 'How much does it cost to use SafeTrack Plus III?',
        a: 'SafeTrack Plus III uses a prepaid credit system. Each location inquiry costs ₱0.99, deducted from your account balance. New users receive a 100 peso welcome bonus to get started. There are no monthly fees or subscriptions.'
      },
      {
        q: 'What is the maximum account balance?',
        a: 'The maximum account balance is 200 pesos. This limit helps ensure fair usage across all users. You can top up your balance anytime it falls below this amount.'
      },
      {
        q: 'What payment methods do you accept?',
        a: 'We accept multiple payment methods through PayMongo: GCash, GoTyme, QR PH (scan to pay), and credit/debit cards (Visa, Mastercard). All transactions are processed securely.'
      },
      {
        q: 'Are credits refundable?',
        a: 'No, credits are non-refundable and non-transferable once added to your account. However, unused credits never expire as long as your account remains active.'
      },
      {
        q: 'How do I check my balance?',
        a: 'Your current balance is always visible on your dashboard in the Balance Card. You can also view your transaction history to see all credits added and location inquiries made.'
      }
    ]
  },
  {
    id: 'referral',
    title: 'Referral Program',
    icon: Users,
    color: 'text-rose-500',
    questions: [
      {
        q: 'How does the referral program work?',
        a: 'Share your unique referral code with friends and family. When they sign up using your code, you earn 15 pesos in credits, and they receive the standard 100 peso welcome bonus. It\'s a win-win!'
      },
      {
        q: 'Where do I find my referral code?',
        a: 'Your referral code is displayed on your dashboard in the Referral Card. You can copy it directly or share it via WhatsApp, Messenger, or any messaging app.'
      },
      {
        q: 'Is there a limit to how many people I can refer?',
        a: 'Yes, each account can refer up to 30 people. Once you reach this limit, the referral card will be hidden from your dashboard. This allows you to earn up to 450 pesos in referral credits.'
      },
      {
        q: 'When do I receive my referral bonus?',
        a: 'Referral bonuses are credited instantly when your referred friend completes their account registration. The credits are added to your balance automatically.'
      }
    ]
  },
  {
    id: 'technical',
    title: 'Technical Requirements',
    icon: Smartphone,
    color: 'text-blue-500',
    questions: [
      {
        q: 'What devices can be tracked?',
        a: 'Any smartphone with GPS capability and a modern web browser can be tracked. This includes Android phones and iPhones. The tracker app works as a Progressive Web App (PWA) that can be installed directly from the browser.'
      },
      {
        q: 'Do I need to download an app from the app store?',
        a: 'No app store download is required. The tracker app is a PWA that installs directly from your browser. Simply open the registration link on the phone to be tracked and follow the installation prompts.'
      },
      {
        q: 'What permissions does the tracker app need?',
        a: 'The tracker app requires location permission to function. It needs "Allow all the time" or "Always" permission to track location even when the app is in the background. Notification permission is optional but recommended for alerts.'
      },
      {
        q: 'How much data does the tracker app use?',
        a: 'The tracker app uses minimal data—approximately 1-2 MB per day for location updates. Downloading offline maps uses more data depending on the area size and zoom levels selected.'
      },
      {
        q: 'Can I use SafeTrack Plus III offline?',
        a: 'The dashboard requires an internet connection to display real-time locations. However, you can download map areas for offline viewing before traveling to areas with poor connectivity. The tracker app also requires internet to transmit location data.'
      },
      {
        q: 'How many devices can I track?',
        a: 'Each account can track up to 16 devices. This is ideal for families, small teams, tour groups, or classrooms. You can add, remove, and manage devices anytime from your dashboard.'
      }
    ]
  },
  {
    id: 'account',
    title: 'Account & Security',
    icon: Bell,
    color: 'text-cyan-500',
    questions: [
      {
        q: 'How do I create an account?',
        a: 'Click "Get Started" or "Sign Up" on our homepage. Enter your email, create a password, and provide your full name. You\'ll receive a 100 peso welcome bonus upon registration.'
      },
      {
        q: 'Is my data secure?',
        a: 'Yes, we take security seriously. All data is transmitted over encrypted connections (HTTPS), stored in secure databases with row-level security, and protected by unique device tokens. We never share your location data with third parties.'
      },
      {
        q: 'Can I delete my account?',
        a: 'Yes, you can request account deletion by contacting our support team. All your data, including tracked devices and location history, will be permanently deleted. Remaining credits are forfeited upon deletion.'
      },
      {
        q: 'What happens if I forget my password?',
        a: 'Click "Forgot Password" on the login page and enter your email. You\'ll receive a password reset link. For security, reset links expire after 24 hours.'
      },
      {
        q: 'Can I use SafeTrack Plus III on multiple browsers?',
        a: 'Yes, you can log in to your account from any browser or device. Your tracked devices, balance, and settings sync across all your sessions.'
      }
    ]
  }
];

const FAQ = () => {
  const [isContactOpen, setIsContactOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          {/* Hero */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-primary mb-6">
              <HelpCircle className="h-8 w-8 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-display font-bold mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Find answers to common questions about SafeTrack Plus III. Can't find what you're looking for? Contact our support team.
            </p>
          </div>

          {/* FAQ Categories */}
          <div className="space-y-8">
            {faqCategories.map((category) => (
              <Card key={category.id} className="overflow-hidden">
                <CardHeader className="bg-muted/30">
                  <CardTitle className="flex items-center gap-3">
                    <category.icon className={`h-5 w-5 ${category.color}`} />
                    {category.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <Accordion type="single" collapsible className="w-full">
                    {category.questions.map((item, index) => (
                      <AccordionItem key={index} value={`${category.id}-${index}`}>
                        <AccordionTrigger className="text-left hover:no-underline">
                          <span className="font-medium">{item.q}</span>
                        </AccordionTrigger>
                        <AccordionContent className="text-muted-foreground">
                          {item.a}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Contact CTA */}
          <Card className="mt-12 bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="py-8 text-center">
              <h2 className="text-2xl font-display font-bold mb-3">
                Still have questions?
              </h2>
              <p className="text-muted-foreground mb-6">
                Our support team is here to help you 24/7.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => setIsContactOpen(true)}>
                    Email Support
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/about">
                    Learn More About Us
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Back Button */}
          <div className="mt-8 flex justify-center">
            <Button variant="ghost" asChild>
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />

      <ContactFormModal open={isContactOpen} onOpenChange={setIsContactOpen} />
    </div>
  );
};

export default FAQ;