"use client";
import { LandingNav } from "@/components/landing/LandingNav";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FeatureGrid } from "@/components/landing/FeatureGrid";
import { PersonaStrip } from "@/components/landing/PersonaStrip";
import { LandingFooter } from "@/components/landing/LandingFooter";

export function LandingPage() {
  return <div className="min-h-screen bg-background"><LandingNav /><main><HeroSection /><HowItWorks /><FeatureGrid /><PersonaStrip /></main><LandingFooter /></div>;
}
