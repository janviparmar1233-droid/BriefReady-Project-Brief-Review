import {
  CheckSquare,
  Copy,
  FileSearch,
  HardDrive,
  ListChecks,
  Quote,
} from 'lucide-react';

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-[#ADBBDA]/40 bg-[#EDE8F5]/45 py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium text-[#3D52A0]">Capabilities</p>
            <h2 className="font-editorial mt-2 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.1] text-[#162044]">
              Built for accuracy before kickoff.
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-[1.6] text-[#253466]/80">
            Every extracted claim points back to exact wording in the source message—or is clearly
            marked as missing or suggested.
          </p>
        </div>

        {/* Asymmetric bento layout */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Primary wide feature */}
          <div className="flex flex-col justify-between rounded-xl border border-[#ADBBDA]/60 bg-white p-6 md:col-span-7">
            <div>
              <Quote className="h-5 w-5 text-[#3D52A0]" aria-hidden="true" />
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-[#162044]">
                Verbatim quote verification
              </h3>
              <p className="mt-2 max-w-lg text-[14.5px] leading-[1.6] text-[#253466]/80">
                Every confirmed requirement, flagged vague phrase, and explicit deliverable carries
                an exact substring copied from the client&apos;s text. Toggle quote highlighting on
                the original message to verify every match at a glance.
              </p>
            </div>
            <div className="mt-6 rounded-lg border border-[#ADBBDA]/45 bg-[#EDE8F5]/55 px-4 py-3 text-[13px] leading-relaxed text-[#162044]">
              <span className="text-[#3D52A0]/80">Source match: </span>
              <mark className="rounded bg-[#7091E6]/25 px-1 text-[#162044]">
                &ldquo;We&apos;d like a contact form and newsletter signup&rdquo;
              </mark>
              <span className="text-[#3D52A0]/80"> · verified exact substring</span>
            </div>
          </div>

          {/* Secondary navy contrast card */}
          <div className="flex flex-col justify-between rounded-xl bg-[#162044] p-6 text-white md:col-span-5">
            <div>
              <FileSearch className="h-5 w-5 text-[#7091E6]" aria-hidden="true" />
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.01em] text-white">
                Missing-decision audit
              </h3>
              <p className="mt-2 text-[14.5px] leading-[1.6] text-[#ADBBDA]">
                Automatically checks pages, content ownership, budget range, launch deadline,
                hosting, maintenance, integrations, audience, and sign-off process so silent gaps
                surface early.
              </p>
            </div>
            <p className="mt-6 border-t border-white/15 pt-4 text-[12.5px] text-[#ADBBDA]">
              9 core scoping areas checked on every run
            </p>
          </div>

          {/* Row 2: 3 clean equal/asymmetric cards */}
          <div className="rounded-xl border border-[#ADBBDA]/60 bg-white p-6 md:col-span-4">
            <ListChecks className="h-5 w-5 text-[#3D52A0]" aria-hidden="true" />
            <h3 className="mt-4 text-[16.5px] font-semibold text-[#162044]">
              Explicit vs. suggested scope
            </h3>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#253466]/80">
              Deliverables are strictly split between items the client actually asked for and
              recommended checklist items like QA or handoff docs.
            </p>
          </div>

          <div className="rounded-xl border border-[#ADBBDA]/60 bg-white p-6 md:col-span-4">
            <CheckSquare className="h-5 w-5 text-[#3D52A0]" aria-hidden="true" />
            <h3 className="mt-4 text-[16.5px] font-semibold text-[#162044]">
              Inline editing &amp; checklists
            </h3>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#253466]/80">
              Edit extracted text, add custom requirements, record client answers to missing
              decisions, and tick checklist items as scope is confirmed.
            </p>
          </div>

          <div className="rounded-xl border border-[#ADBBDA]/60 bg-white p-6 md:col-span-4">
            <div className="flex items-center gap-3 text-[#3D52A0]">
              <Copy className="h-5 w-5" aria-hidden="true" />
              <HardDrive className="h-5 w-5 text-[#7091E6]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-[16.5px] font-semibold text-[#162044]">
              Section copy &amp; local save
            </h3>
            <p className="mt-2 text-[14px] leading-[1.6] text-[#253466]/80">
              Copy any single section or download the full Markdown brief. Drafts automatically save
              in localStorage so your work stays ready between sessions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
