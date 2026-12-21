import Link from "next/link";
import { hasProjects } from "@/lib/projects";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative h-svh overflow-hidden bg-background font-(family-name:--font-body) text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30 bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[64px_64px] mask-[linear-gradient(to_bottom,transparent,black_20%,black_75%,transparent)]" />
      <div className="relative mx-auto flex h-full max-w-360 flex-col px-6 sm:px-[5vw] xl:px-18">
        <div className="grid min-h-0 flex-1 content-center items-center gap-6 py-4 md:grid-cols-2 md:gap-[clamp(32px,7vw,110px)]">
          <section className="max-w-145" aria-labelledby="not-found-title">
            <div className="flex items-center gap-2.5 font-(family-name:--font-code) text-[10px] font-medium tracking-[.14em] text-signal-foreground"><span className="h-1.5 w-1.5 rounded-full bg-signal " /> HTTP STATUS / 404</div>
            <h1 id="not-found-title" className="my-4 font-(family-name:--font-display) text-[clamp(2.8rem,6.2vw,6.5rem)] leading-[.99] font-semibold tracking-[-.055em] md:my-6">This route<br /><em className="text-muted-foreground not-italic">doesn’t exist.</em></h1>
            <p className="max-w-105 text-sm leading-relaxed text-subtle md:text-[17px]">The request reached the server, but there’s nothing at this address. Let’s get you back to a known route.</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-9">
              <Link href="/" className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-signal px-[19px] text-sm font-medium text-primary-foreground no-underline transition-colors hover:bg-signal-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"><ArrowLeft size={17} aria-hidden="true" /> Back to home</Link>
              {hasProjects && (
                <Link href="/#projects" className="inline-flex min-h-12 items-center gap-2.5 text-sm font-medium text-foreground no-underline transition-colors hover:text-signal-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none">Explore projects <ArrowUpRight size={16} aria-hidden="true" /></Link>
              )}
            </div>
          </section>

          <div aria-hidden="true" className="w-full max-w-150 [@media(max-height:620px)_and_(max-width:767px)]:hidden">
            <div className="py-2">
              <div className="flex justify-between gap-2 font-(family-name:--font-code) text-[9px] tracking-widest text-muted-foreground md:text-[10px]"><span>RESPONSE CODE</span><span className="text-signal-foreground">ERR_NOT_FOUND</span></div>
              <div className="my-2 text-center font-(family-name:--font-display) text-[clamp(5rem,17svh,13rem)] leading-none font-semibold tracking-[-.09em] text-foreground md:my-4">4<span className="text-transparent [-webkit-text-stroke:1px_var(--system)]">0</span>4</div>
              <div className="mb-4 flex items-center md:mb-8"><span className="h-2.25 w-2.25 shrink-0 rounded-full border border-system bg-system " /><span className="h-px flex-1 bg-border-strong" /><span className="grid h-6.25 w-6.25 place-items-center border border-signal font-(family-name:--font-code) text-signal-foreground">×</span><span className="h-px flex-1 bg-border-strong" /><span className="h-2.25 w-2.25 shrink-0 rounded-full border border-system" /></div>
              <div className="border-t border-border font-(family-name:--font-code) text-[9px] md:text-[10px]">
                {[["01", "request", "received"], ["02", "route lookup", "no match"], ["03", "response", "404 / not found"]].map(([number, label, result]) => <div key={number} className="grid grid-cols-[24px_1fr_auto] gap-3 border-b border-border py-1.5 md:py-3"><span className="text-muted-foreground">{number}</span><span className="text-foreground">{label}</span><span className="text-signal-foreground">{result}</span></div>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

