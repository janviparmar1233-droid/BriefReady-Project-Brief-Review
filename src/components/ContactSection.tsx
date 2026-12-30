export function ContactSection() {
  return (
    <section
      id="contact"
      className="bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="rounded-xl border border-[#ADBBDA]/60 bg-gradient-to-br from-[#EDE8F5]/65 via-white to-[#EDE8F5]/35 px-6 py-10 sm:px-10 sm:py-12">
          <p className="text-[13px] font-medium text-[#3D52A0]">Contact</p>
          <h2 className="font-editorial mt-2 text-[clamp(2rem,3vw,2.6rem)] leading-[1.1] text-[#162044]">
            Get in touch
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] leading-[1.7] text-[#253466]/85">
            Have feedback on BriefReady, suggestions for additional brief-review rules, or a real
            client request you think our rule set should catch? Reach out to the BriefReady team
            during the hackathon demo session—we&apos;d be glad to hear how you scope projects and
            improve the rules together.
          </p>
        </div>
      </div>
    </section>
  );
}
