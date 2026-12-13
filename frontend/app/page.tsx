import { Wordmark } from "@/components/BrandMark";
import { CaptionSample } from "@/components/CaptionSample";
import { JoinForm } from "@/components/JoinForm";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col">
      <div aria-hidden="true" className="studio-grid pointer-events-none absolute inset-0" />
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Wordmark />
        <span className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-[0.14em] text-muted">
          <span className="rounded border border-line px-1.5 py-0.5 text-soft">TR</span>
          <span className="rounded border border-line px-1.5 py-0.5 text-soft">EN</span>
          <span className="rounded border border-line px-1.5 py-0.5 text-soft">DE</span>
        </span>
      </header>
      <main className="relative mx-auto grid w-full max-w-6xl flex-1 content-center gap-8 px-5 pb-12 pt-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-x-20 lg:gap-y-7 lg:pb-8 lg:pt-0">
          <section className="flex flex-col gap-5 lg:gap-4 lg:self-end">
            <p className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.18em] text-amber">
              <span aria-hidden="true" className="h-px w-8 bg-amber" />
              Live speech translation
            </p>
            <h1 className="max-w-[13ch] text-[2.75rem] lg:max-w-[16ch] font-semibold leading-[0.95] tracking-[-0.02em] sm:text-[4.25rem] lg:text-[3.875rem]">
              Everyone reads the meeting in <span className="text-amber">their own language.</span>
            </h1>
            {/* The same sentence as the others would read it: the product in one glance. */}
            <dl aria-hidden="true" className="flex flex-col gap-1.5 border-l border-line pl-4 text-base text-muted">
              <div className="flex gap-3">
                <dt className="w-6 shrink-0 font-display font-semibold tracking-wide text-soft">TR</dt>
                <dd lang="tr">Herkes toplantıyı kendi dilinde okur.</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-6 shrink-0 font-display font-semibold tracking-wide text-soft">DE</dt>
                <dd lang="de">Alle lesen das Meeting in ihrer eigenen Sprache.</dd>
              </div>
            </dl>
            <p className="max-w-lg text-lg text-soft">
              Hold to talk in Turkish, English or German. The others see your words as live subtitles in
              theirs, with your name above them.
            </p>
          </section>
        <section className="w-full lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <JoinForm />
        </section>
        <section className="lg:self-start">
          <CaptionSample />
        </section>
      </main>
    </div>
  );
}
