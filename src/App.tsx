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
   
import React from 'react';

const App: React.FC = () => {
  return (
    <div>
      SafeTrack Plus App Loaded
    </div>
  );
};

export default App;