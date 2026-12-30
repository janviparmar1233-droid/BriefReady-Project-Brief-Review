import { ArrowDownRight, ArrowRight, CheckSquare, FileQuestion, Quote } from 'lucide-react';

interface HeroSectionProps {
  onStartReviewing: () => void;
  onTrySample: () => void;
}

export function HeroSection({ onStartReviewing, onTrySample }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#ADBBDA]/45 bg-gradient-to-b from-[#EDE8F5]/75 via-[#EDE8F5]/35 to-white"
    >
      <div className="editorial-grid pointer-events-none absolute inset-0 opacity-65" aria-hidden="true" />

      {/* Soft ambient periwinkle light wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#7091E6]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[300px] w-[300px] rounded-full bg-[#ADBBDA]/25 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-12 lg:gap-8 lg:py-20">
        {/* Left column: Editorial proposition */}
        <div className="lg:col-span-6">
          <p className="mb-4 text-[13px] font-medium text-[#3D52A0]">
            Project Brief Review
            <span className="mx-2 text-[#8697C4]" aria-hidden="true">
              ·
            </span>
            Rule-based &amp; local-first
          </p>

          <h1 className="font-editorial text-[clamp(2.5rem,4.4vw,3.9rem)] leading-[1.06] tracking-[-0.015em] text-[#162044]">
            Turn vague client emails into{' '}
            <span className="italic text-[#3D52A0]">clear, quote-backed</span> briefs.
          </h1>

          <p className="mt-5 max-w-xl text-[15.5px] leading-[1.65] text-[#253466]/85">
            Paste a raw project request and get structured requirements with exact verbatim quotes,
            flagged ambiguities, missing decisions, split deliverables, and client-ready
            questions—all analyzed deterministically in your browser with no AI guesswork.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartReviewing}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#3D52A0] px-5 py-3 text-[14px] font-medium text-white shadow-[0_8px_24px_-8px_rgba(61,82,160,0.55)] transition-all duration-150 hover:bg-[#162044]"
            >
              Start Reviewing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTrySample}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-[14px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5] hover:text-[#162044]"
            >
              Try a sample request
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#ADBBDA]/45 pt-5 text-[12.5px] text-[#3D52A0]/80">
            <span>Exact substring quotes</span>
            <span className="text-[#ADBBDA]" aria-hidden="true">
              /
            </span>
            <span>Zero invented scope</span>
            <span className="text-[#ADBBDA]" aria-hidden="true">
              /
            </span>
            <span>Saved locally via browser storage</span>
          </div>
        </div>

        {/* Right column: Layered 3D geometric platforms & floating interface cards */}
        <div
          className="relative flex min-h-[340px] items-center justify-center sm:min-h-[410px] lg:col-span-6 lg:min-h-[430px]"
          aria-hidden="true"
        >
          {/* Isometric 3D geometric platform stack */}
          <div className="iso-stage relative h-[320px] w-[320px] sm:h-[370px] sm:w-[400px]">
            {/* Bottom base platform */}
            <div className="iso-plane absolute left-1/2 top-[60%] h-[200px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#ADBBDA]/70 bg-gradient-to-br from-[#EDE8F5] to-[#ADBBDA]/55 shadow-[0_28px_48px_-14px_rgba(22,32,68,0.22),0_12px_0_0_#8697C4]" />

            {/* Middle elevated platform */}
            <div className="iso-plane absolute left-1/2 top-[48%] h-[168px] w-[224px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#7091E6]/45 bg-gradient-to-br from-[#7091E6] to-[#3D52A0] shadow-[0_24px_36px_-12px_rgba(61,82,160,0.42),0_10px_0_0_#253466]" />

            {/* Top crisp glass-white platform */}
            <div className="iso-plane absolute left-1/2 top-[38%] h-[132px] w-[184px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/80 bg-gradient-to-br from-white via-[#F6F4FA] to-[#EDE8F5] shadow-[0_18px_30px_-10px_rgba(22,32,68,0.2),0_8px_0_0_#ADBBDA]" />

            {/* Floating card 1: Confirmed Requirement (top left) */}
            <div className="hero-float-a absolute left-0 top-[6%] w-[212px] rounded-xl border border-[#ADBBDA]/65 bg-white/95 p-3.5 shadow-[0_16px_38px_-12px_rgba(22,32,68,0.18)] backdrop-blur-sm sm:left-[-4%] sm:w-[232px]">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#3D52A0]">
                <span className="inline-flex items-center gap-1.5">
                  <Quote className="h-3.5 w-3.5 text-[#7091E6]" />
                  Confirmed requirement
                </span>
                <span className="tabular-nums text-[#8697C4]">01</span>
              </div>
              <p className="mt-1.5 text-[12.5px] font-semibold text-[#162044]">
                Booking &amp; contact form
              </p>
              <p className="mt-1 rounded-md bg-[#EDE8F5]/75 px-2.5 py-1.5 text-[11.5px] leading-snug text-[#253466]">
                &ldquo;book consultations for custom wedding cakes.&rdquo;
              </p>
            </div>

            {/* Floating card 2: Vague Term Flagged (right middle) */}
            <div className="hero-float-b absolute right-0 top-[30%] w-[198px] rounded-xl border border-[#7091E6]/45 bg-[#162044] p-3.5 text-white shadow-[0_18px_40px_-10px_rgba(22,32,68,0.38)] sm:right-[-4%] sm:w-[220px]">
              <div className="flex items-center justify-between text-[11px] text-[#ADBBDA]">
                <span className="inline-flex items-center gap-1.5">
                  <FileQuestion className="h-3.5 w-3.5 text-[#7091E6]" />
                  Vague term flagged
                </span>
                <span className="tabular-nums">02</span>
              </div>
              <p className="mt-1.5 text-[12.5px] font-medium text-white">
                &ldquo;modern, clean, and ASAP&rdquo;
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#ADBBDA]">
                Needs 2–3 visual references and a calendar launch date.
              </p>
            </div>

            {/* Floating card 3: Deliverables split (bottom left) */}
            <div className="hero-float-c absolute bottom-[2%] left-[4%] w-[224px] rounded-xl border border-[#ADBBDA]/70 bg-white/95 p-3.5 shadow-[0_18px_40px_-14px_rgba(22,32,68,0.2)] backdrop-blur-sm sm:left-[6%] sm:w-[244px]">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#3D52A0]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5 text-[#3D52A0]" />
                  Deliverables checklist
                </span>
                <span className="tabular-nums text-[#8697C4]">3 / 6</span>
              </div>
              <div className="mt-2 space-y-1.5 text-[11.5px] text-[#162044]">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">Home &amp; About pages</span>
                  <span className="shrink-0 text-[10.5px] text-[#3D52A0]">Explicit</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[#EDE8F5] pt-1.5">
                  <span className="truncate text-[#253466]/80">Launch QA &amp; redirects</span>
                  <span className="shrink-0 text-[10.5px] text-[#8697C4]">Suggested</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
