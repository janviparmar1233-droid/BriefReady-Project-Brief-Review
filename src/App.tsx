import { useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { BriefWorkspace } from './components/BriefWorkspace';
import { ContactSection } from './components/ContactSection';
import { FeaturesSection } from './components/FeaturesSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { Navbar } from './components/Navbar';
import { SAMPLE_REQUESTS } from './lib/briefAnalyzer';

export default function App() {
  const [pendingSampleId, setPendingSampleId] = useState<string | null>(null);

  const scrollToWorkspace = () => {
    const el = document.getElementById('workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTrySample = () => {
    setPendingSampleId(SAMPLE_REQUESTS[0].id);
    scrollToWorkspace();
  };

  return (
    <div className="min-h-screen bg-white text-[#162044]">
      <Navbar onStartReviewing={scrollToWorkspace} />
      <main>
        <HeroSection
          onStartReviewing={scrollToWorkspace}
          onTrySample={handleTrySample}
        />
        <HowItWorksSection />
        <FeaturesSection />
        <BriefWorkspace
          pendingSampleId={pendingSampleId}
          onSampleConsumed={() => setPendingSampleId(null)}
        />
        <AboutSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
