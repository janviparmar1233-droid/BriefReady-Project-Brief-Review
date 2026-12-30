export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#162044] text-[#ADBBDA]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center">
        <div>
          <a
            href="#top"
            className="font-editorial text-[1.65rem] leading-none text-white transition-opacity hover:opacity-85"
          >
            BriefReady
          </a>
          <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-[#ADBBDA]/85">
            Project brief review powered by transparent, rule-based JavaScript analysis and local
            browser storage.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px]"
        >
          <a href="#how-it-works" className="transition-colors hover:text-white">
            How It Works
          </a>
          <a href="#features" className="transition-colors hover:text-white">
            Features
          </a>
          <a href="#workspace" className="transition-colors hover:text-white">
            Workspace
          </a>
          <a href="#about" className="transition-colors hover:text-white">
            About
          </a>
          <a href="#contact" className="transition-colors hover:text-white">
            Contact
          </a>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-5 py-4 text-[12.5px] text-[#8697C4] sm:flex-row sm:px-8">
          <p>&copy; {year} BriefReady – Project Brief Review.</p>
          <p>Local-first · No AI API calls · Verbatim source quotes</p>
        </div>
      </div>
    </footer>
  );
}
