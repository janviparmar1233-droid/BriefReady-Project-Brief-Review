const STEPS = [
  {
    number: '01',
    title: 'Paste the raw request',
    description:
      'Drop in a client email, Slack message, or discovery note as written. Nothing leaves your browser and nothing is sent to an external API.',
  },
  {
    number: '02',
    title: 'Inspect rule-based findings',
    description:
      'Deterministic patterns extract confirmed requirements with exact quotes, flag vague wording, separate explicit from suggested deliverables, and list missing decisions.',
  },
  {
    number: '03',
    title: 'Edit, verify & copy',
    description:
      'Refine any line inline, tick off deliverables, answer resolved gaps, and copy individual sections or the complete Markdown brief straight into your proposal.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-b border-[#ADBBDA]/40 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-[#3D52A0]">How it works</p>
          <h2 className="font-editorial mt-2 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.1] text-[#162044]">
            A disciplined review flow in three steps.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {STEPS.map((step, index) => (
            <div
              key={step.number}
              className="flex flex-col border-t border-[#ADBBDA]/65 pt-5"
            >
              <span className="tabular-nums text-[13px] font-medium text-[#7091E6]">
                {step.number}.
              </span>
              <h3 className="mt-2.5 text-[18px] font-semibold tracking-[-0.01em] text-[#162044]">
                {step.title}
              </h3>
              <p className="mt-2 text-[14.5px] leading-[1.6] text-[#253466]/80">
                {step.description}
              </p>
              {index < STEPS.length - 1 && (
                <span className="sr-only">Followed by step {index + 2}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
