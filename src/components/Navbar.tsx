import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  onStartReviewing: () => void;
}

const NAV_LINKS = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Workspace', href: '#workspace' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

export function Navbar({ onStartReviewing }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  const handleCtaClick = () => {
    setMobileOpen(false);
    onStartReviewing();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#ADBBDA]/45 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          className="font-editorial shrink-0 whitespace-nowrap text-[1.6rem] leading-none tracking-tight text-[#162044] transition-opacity hover:opacity-80"
        >
          BriefReady
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="shrink-0 whitespace-nowrap text-[13.5px] font-medium text-[#3D52A0]/85 transition-colors hover:text-[#162044]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary CTA (+ mobile menu trigger) */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCtaClick}
            className="hidden shrink-0 whitespace-nowrap rounded-lg bg-[#3D52A0] px-4 py-2 text-[13px] font-medium text-white transition-colors duration-150 hover:bg-[#162044] md:inline-flex"
          >
            Start Reviewing
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#ADBBDA]/60 text-[#162044] transition-colors hover:bg-[#EDE8F5] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-[#ADBBDA]/40 bg-white px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={handleLinkClick}
                className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#162044] transition-colors hover:bg-[#EDE8F5]/70"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={handleCtaClick}
              className="mt-2 w-full rounded-lg bg-[#3D52A0] px-4 py-3 text-center text-[14px] font-medium text-white transition-colors hover:bg-[#162044]"
            >
              Start Reviewing
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
