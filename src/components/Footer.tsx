import { useState } from 'react';
import { MapPin, Mail, Phone, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ContactButtons } from './ContactButtons';
import { ContactFormModal } from './ContactFormModal';

const quickLinks = [
  { name: 'Home', path: '/' },
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Pricing', path: '/pricing' },
  { name: 'About', path: '/about' },
  { name: 'FAQ', path: '/faq' },
];

const legalLinks = [
  { name: 'Privacy Policy', path: '/legal?tab=privacy' },
  { name: 'Terms of Service', path: '/legal?tab=terms' },
  { name: 'Cookie Policy', path: '/legal?tab=cookies' },
];

export function Footer() {
  const [showContactModal, setShowContactModal] = useState(false);

  return (
    <footer className="bg-card border-t border-border relative overflow-hidden">
      {/* Background decoration - hidden on mobile */}
      <div className="absolute inset-0 pointer-events-none opacity-50 hidden md:block">
        <div className="blob w-[200px] lg:w-[300px] h-[200px] lg:h-[300px] bg-primary/3 -top-20 lg:-top-32 -right-20 lg:-right-32" />
        <div className="blob w-[150px] lg:w-[200px] h-[150px] lg:h-[200px] bg-accent/3 -bottom-16 lg:-bottom-20 -left-16 lg:-left-20" />
      </div>

      <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-2 gap-8 sm:gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-2 lg:col-span-1 space-y-4 sm:space-y-5">
            <Link to="/" className="inline-flex items-center gap-2 group">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-primary shadow-glow transition-transform duration-300 group-hover:scale-105">
                <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
              </div>
              <span className="font-display text-base sm:text-lg font-bold">SafeTrack Plus III</span>
            </Link>
            <p className="text-xs sm:text-sm lg:text-base text-muted-foreground leading-relaxed max-w-xs">
              Keep your loved ones and your team safe with real-time GPS tracking and geofence alerts.
            </p>
            <ContactButtons />
          </div>

          {/* Quick Links */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-display font-semibold text-sm sm:text-base lg:text-lg">Quick Links</h3>
            <ul className="space-y-2">
              {quickLinks.map((item) => (
                <li key={item.name}>
                  <Link 
                    to={item.path} 
                    className="inline-flex items-center gap-1 text-xs sm:text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors group"
                  >
                    {item.name}
                    <ArrowUpRight className="h-2.5 w-2.5 sm:h-3 sm:w-3 opacity-0 -translate-y-0.5 translate-x-0.5 group-hover:opacity-100 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-3 sm:space-y-4">
            <h3 className="font-display font-semibold text-sm sm:text-base lg:text-lg">Legal</h3>
            <ul className="space-y-2">
              {legalLinks.map((item) => (
                <li key={item.name}>
                  <Link 
                    to={item.path} 
                    className="inline-flex items-center gap-1 text-xs sm:text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors group"
                  >
                    {item.name}
                    <ArrowUpRight className="h-2.5 w-2.5 sm:h-3 sm:w-3 opacity-0 -translate-y-0.5 translate-x-0.5 group-hover:opacity-100 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 md:col-span-1 space-y-3 sm:space-y-4">
            <h3 className="font-display font-semibold text-sm sm:text-base lg:text-lg">Contact Us</h3>
            <ul className="space-y-2.5 sm:space-y-3">
              <li>
                <button 
                  onClick={() => setShowContactModal(true)}
                  className="flex items-center gap-2 text-xs sm:text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors flex-shrink-0">
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                  </div>
                  <span className="break-all">support@safetrack-plus.com</span>
                </button>
              </li>
              <li>
                <a 
                  href="https://wa.me/639983079389" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex items-center gap-2 text-xs sm:text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors group"
                >
                  <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors flex-shrink-0">
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
                  </div>
                  +63 998 307 9389
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 sm:mt-14 pt-6 sm:pt-8 border-t border-border">
          <p className="text-center text-[10px] sm:text-xs lg:text-sm text-muted-foreground">
            © {new Date().getFullYear()} SafeTrack Plus III. All rights reserved. By NaviAsia Travel and Tours
          </p>
        </div>
      </div>

      <ContactFormModal open={showContactModal} onOpenChange={setShowContactModal} />
    </footer>
  );
}
