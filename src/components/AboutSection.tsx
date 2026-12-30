export function AboutSection() {
  return (
    <section
      id="about"
      className="border-b border-[#ADBBDA]/40 bg-[#EDE8F5]/45 py-14 sm:py-16"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="text-[13px] font-medium text-[#3D52A0]">About BriefReady</p>
          <h2 className="font-editorial mt-2 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.1] text-[#162044]">
            Honest clarity before a single pixel is designed.
          </h2>
        </div>

        <div className="space-y-4 text-[15px] leading-[1.7] text-[#253466]/85 lg:col-span-7">
          <p>
            Most project misalignments start long before code is written—inside short, enthusiastic
            emails packed with phrases like &ldquo;modern look,&rdquo; &ldquo;a few pages,&rdquo;
            and &ldquo;launch soon.&rdquo; BriefReady was created during our hackathon to make
            spotting those gaps fast, calm, and repeatable.
          </p>
          <p>
            Rather than sending client messages to a black-box language model that might paraphrase
            or invent scope, BriefReady runs a transparent, rule-based analyzer directly inside your
            browser. Every confirmed requirement and flagged ambiguity links to the exact quote it
            came from, and everything you save stays locally in your browser&apos;s storage.
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-[#ADBBDA]/55 pt-6 sm:grid-cols-3">
            <div>
              <dt className="text-[12.5px] font-medium text-[#3D52A0]">Analysis engine</dt>
              <dd className="mt-1 text-[14px] text-[#162044]">Deterministic JavaScript rules</dd>
            </div>
            <div>
              <dt className="text-[12.5px] font-medium text-[#3D52A0]">Data privacy</dt>
              <dd className="mt-1 text-[14px] text-[#162044]">Stored locally in your browser</dd>
            </div>
            <div>
              <dt className="text-[12.5px] font-medium text-[#3D52A0]">Quote policy</dt>
              <dd className="mt-1 text-[14px] text-[#162044]">Verified exact substrings only</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
