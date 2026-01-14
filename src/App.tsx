import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ContactButtons } from "@/components/ContactButtons";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Pricing from "./pages/Pricing";
import About from "./pages/About";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import InstallTracker from "./pages/InstallTracker";
import Legal from "./pages/Legal";
import FAQ from "./pages/FAQ";
import Admin from "./pages/Admin";
import GPSTracking from "./pages/GPSTracking";
import NotFound from "./pages/NotFound";
import { Geolocation } from "@capacitor/geolocation";
import { BackgroundGeolocation } from "@capacitor-community/background-geolocation";
import { useEffect } from "react";

const queryClient = new QueryClient();
async function startBackgroundTracking() {
  try {
    // Ask for location permission
    const permission = await Geolocation.requestPermissions();

    if (permission.location !== "granted") {
      alert("Location permission is required for background tracking.");
      return;
    }

    // Start background GPS tracking
    await BackgroundGeolocation.start();
    console.log("Background GPS tracking started");
  } catch (error) {
    console.error("GPS tracking error:", error);
  }
}
const App = () => {
  useEffect(() => {
    startBackgroundTracking();
  }, []);

  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/install-tracker" element={<InstallTracker />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/gps-tracking" element={<GPSTracking />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <ContactButtons />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
