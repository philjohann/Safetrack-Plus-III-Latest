import { MapPin, Menu, X, LogOut, User, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useAdminRole } from '@/hooks/useAdminRole';
import { NotificationBell } from '@/components/dashboard/NotificationBell';

const navigation = [
  { name: 'Home', href: '/' },
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Pricing', href: '/pricing' },
  { name: 'About', href: '/about' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { isAdmin } = useAdminRole();

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header 
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled 
          ? "glass-strong shadow-sm py-2" 
          : "bg-transparent py-2.5 sm:py-3 lg:py-4"
      )}
    >
      <nav className="container mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-primary shadow-glow transition-transform duration-300 group-hover:scale-105">
            <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className={cn(
              "font-display text-sm sm:text-lg font-bold leading-tight transition-colors",
              scrolled ? "text-foreground" : "text-slate-200"
            )}>
              SafeTrack <span className="text-accent">Plus III</span>
            </span>
            <span className={cn(
              "text-[8px] sm:text-[10px] italic leading-none transition-colors hidden sm:block",
              scrolled ? "text-muted-foreground" : "text-foreground/60"
            )}>
              By NaviAsia Travel and Tours
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex lg:gap-x-1">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200",
                location.pathname === item.href 
                  ? "text-primary bg-primary/15" 
                  : scrolled 
                    ? "text-slate-200 hover:text-primary hover:bg-primary/10"
                    : "text-slate-200 hover:text-white hover:bg-white/10"
              )}
            >
              {item.name}
            </Link>
          ))}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex lg:items-center lg:gap-3">
          {user ? (
            <>
              {isAdmin && (
                <Button variant="outline" size="sm" className="gap-2" asChild>
                  <Link to="/admin">
                    <Shield className="h-4 w-4" />
                    Admin
                  </Link>
                </Button>
              )}
              <NotificationBell userId={user.id} />
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50">
                <User className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground max-w-[120px] truncate">
                  {profile?.full_name || user.email}
                </span>
                <span className="text-sm font-semibold text-primary">
                  ₱{Number(profile?.balance || 0).toFixed(2)}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button 
                variant="ghost" 
                size="sm" 
                asChild
                className={cn(
                  "font-semibold",
                  !scrolled && "text-foreground/90 hover:text-foreground hover:bg-foreground/10"
                )}
              >
                <Link to="/login">Log in</Link>
              </Button>
              <Button variant="hero" size="default" asChild>
                <Link to="/signup">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className={cn(
            "lg:hidden flex items-center justify-center h-9 w-9 rounded-lg transition-colors",
            scrolled 
              ? "text-foreground hover:bg-muted/50" 
              : "text-foreground/90 hover:bg-foreground/10"
          )}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Navigation */}
      <div 
        className={cn(
          "lg:hidden overflow-hidden transition-all duration-300 ease-out-expo",
          mobileMenuOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="glass-strong border-t border-border/50 mt-2">
          <div className="container mx-auto px-4 py-3 space-y-1.5">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={cn(
                  "block rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                  location.pathname === item.href
                    ? "bg-primary/15 text-primary"
                    : "text-foreground hover:bg-muted/60 hover:text-primary"
                )}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
            
            <div className="pt-3 border-t border-border/50 space-y-2.5">
              {user ? (
                <>
                  {isAdmin && (
                    <Button variant="outline" asChild className="w-full justify-start gap-2 h-10" onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/admin">
                        <Shield className="h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    </Button>
                  )}
                  <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <span className="text-xs font-medium text-foreground truncate max-w-[120px]">
                        {profile?.full_name || user.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-primary">
                        ₱{Number(profile?.balance || 0).toFixed(2)}
                      </span>
                      <NotificationBell userId={user.id} />
                    </div>
                  </div>
                  <Button variant="outline" className="w-full justify-center gap-2 h-10" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Button variant="outline" asChild className="w-full h-10">
                    <Link to="/login" onClick={() => setMobileMenuOpen(false)}>Log in</Link>
                  </Button>
                  <Button variant="hero" asChild className="w-full h-10">
                    <Link to="/signup" onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
