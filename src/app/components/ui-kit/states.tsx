import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Error box. The message itself is the alert, so it is announced once. */
export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p role="alert" className={cn(
            "rounded-lg border-2 border-destructive bg-[#ffe9e6] px-3 py-2 text-sm font-semibold text-destructive",
            className,
        )}>
            {children}
        </p>
    );
}

export function LoadingNote({ children }: { children: ReactNode }) {
    return (
        <p role="status" className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
            <span aria-hidden="true"
                  className="size-4 shrink-0 animate-spin rounded-full border-2 border-ink border-t-tangerine" />
            {children}
        </p>
    );
}

export function EmptyState({ children }: { children: ReactNode }) {
    return (
        <div className="grid justify-items-center gap-4 rounded-xl border-2 border-dashed border-ink bg-card px-6 py-10 text-center">
            <span aria-hidden="true" className="flex gap-1.5">
                <span className="size-4 rounded-full border-2 border-ink bg-tangerine" />
                <span className="size-4 rounded-full border-2 border-ink bg-lime" />
                <span className="size-4 rounded-full border-2 border-ink bg-bubblegum" />
            </span>
            <p className="max-w-md font-semibold">{children}</p>
        </div>
    );
}
