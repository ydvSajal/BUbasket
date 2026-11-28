import React, { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { HelmetProvider } from "react-helmet-async";
import ErrorBoundary from "@/components/ErrorBoundary";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";

// Lazy load pages for better initial load performance
const Index = lazy(() => import("./pages/Index"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Login = lazy(() => import("./pages/Login"));
const Listings = lazy(() => import("./pages/Listings"));
const Sell = lazy(() => import("./pages/Sell"));
const Chat = lazy(() => import("./pages/Chat"));
const Conversations = lazy(() => import("./pages/Conversations"));
const Privacy = lazy(() => import("./pages/Privacy"));
const EmailConfirmed = lazy(() => import("./pages/EmailConfirmed"));
const Profile = lazy(() => import("./pages/Profile"));
const MyListings = lazy(() => import("./pages/MyListings"));
const CabSharing = lazy(() => import("./pages/CabSharing"));
const CabConversations = lazy(() => import("./pages/CabConversations"));
const CabChat = lazy(() => import("./pages/CabChat"));
const MyCabRides = lazy(() => import("./pages/MyCabRides"));

// Loading component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-atmospheric">
    <div className="text-center">
      <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-brand border-t-transparent mb-4" />
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
);

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <TooltipProvider>
          <BrowserRouter>
            <Toaster />
            <SpeedInsights />
            <PWAInstallPrompt />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/listings" element={<Listings />} />
                <Route path="/sell" element={<Sell />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/conversations" element={<Conversations />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/email-confirmed" element={<EmailConfirmed />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/my-listings" element={<MyListings />} />
                <Route path="/cab" element={<CabSharing />} />
                <Route path="/cab-sharing" element={<Navigate to="/cab" replace />} />
                <Route path="/cab-conversations" element={<CabConversations />} />
                <Route path="/cab-chat" element={<CabChat />} />
                <Route path="/my-cab-rides" element={<MyCabRides />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
};

export default App;