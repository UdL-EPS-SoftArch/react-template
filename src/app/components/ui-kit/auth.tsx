import type { ReactNode } from "react";
import { Equalizer } from "@/app/components/ui-kit/states";

/** Login and registration: a "guest list" panel next to the form (hidden on small screens). */
export function AuthLayout({ headline, children }: { headline: string; children: ReactNode }) {
    return (
        <main className="px-4 py-8 sm:px-6 sm:py-14">
            <div className="rise mx-auto grid w-full max-w-4xl items-stretch gap-6 md:grid-cols-[1fr_1.15fr]">
                <aside aria-hidden="true"
                       className="relative hidden flex-col justify-between gap-10 overflow-hidden rounded-2xl bg-violet p-8 shadow-glow-violet md:flex">
                    <div className="spin-slow absolute -right-24 -bottom-24 size-72 rounded-full bg-[repeating-radial-gradient(circle,#0b0714_0_6px,#1d1131_6px_9px)]">
                        <span className="absolute top-6 left-1/2 size-3 -translate-x-1/2 rounded-full bg-lime" />
                    </div>
                    <span className="eyebrow relative">VibeCheck · Guest list</span>
                    <p className="relative font-display text-4xl leading-tight font-extrabold">{headline}</p>
                    <Equalizer className="relative h-10" />
                </aside>
                {children}
            </div>
        </main>
    );
}
