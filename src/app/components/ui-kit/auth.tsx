import type { ReactNode } from "react";

/** Login and registration: a poster panel next to the form (the poster is hidden on small screens). */
export function AuthLayout({ headline, children }: { headline: string; children: ReactNode }) {
    return (
        <main className="px-4 py-8 sm:px-6 sm:py-14">
            <div className="mx-auto grid w-full max-w-4xl items-stretch gap-6 md:grid-cols-[1fr_1.15fr]">
                <aside aria-hidden="true"
                       className="hidden flex-col justify-between gap-10 overflow-hidden rounded-xl border-2 border-ink bg-tangerine p-8 shadow-hard md:flex">
                    <span className="eyebrow">VibeCheck · Lleida</span>
                    <p className="font-display text-5xl leading-none font-extrabold">{headline}</p>
                    <span className="flex gap-2">
                        <span className="size-10 rounded-full border-2 border-ink bg-lime" />
                        <span className="size-10 rounded-full border-2 border-ink bg-bubblegum" />
                        <span className="size-10 rounded-full border-2 border-ink bg-card" />
                    </span>
                </aside>
                {children}
            </div>
        </main>
    );
}
