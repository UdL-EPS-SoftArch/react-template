import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const WIDTHS = { narrow: "max-w-lg", medium: "max-w-3xl", wide: "max-w-6xl" };

/** Common page frame: same gutters and vertical rhythm on every route. */
export function PageShell({ children, width = "wide" }: { children: ReactNode; width?: keyof typeof WIDTHS }) {
    return (
        <main className="px-4 py-8 sm:px-6 sm:py-12">
            <div className={cn("mx-auto flex w-full flex-col gap-7", WIDTHS[width])}>{children}</div>
        </main>
    );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
    return (
        <header className="grid justify-items-start gap-3">
            <p className="eyebrow -rotate-2 rounded-md border-2 border-ink bg-lime px-2.5 py-1">{eyebrow}</p>
            <h1 className="text-4xl font-extrabold tracking-tight wrap-anywhere sm:text-5xl">{title}</h1>
            {children && <p className="max-w-2xl text-lg text-muted-foreground">{children}</p>}
        </header>
    );
}
