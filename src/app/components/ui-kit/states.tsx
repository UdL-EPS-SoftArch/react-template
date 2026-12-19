import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Animated sound bars: the app's "something is happening" mark. Decorative. */
export function Equalizer({ className }: { className?: string }) {
    return (
        <span aria-hidden="true" className={cn("flex h-5 shrink-0 items-end gap-1", className)}>
            {[0, -0.6, -0.25, -0.8, -0.4].map(delay => (
                <span key={delay} className="eq-bar h-full w-1 rounded-full bg-lime" style={{ animationDelay: `${delay}s` }} />
            ))}
        </span>
    );
}

/** Error box. The message itself is the alert, so it is announced once. */
export function ErrorNote({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <p role="alert" className={cn(
            "rounded-xl border border-destructive bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive",
            className,
        )}>
            {children}
        </p>
    );
}

export function LoadingNote({ children }: { children: ReactNode }) {
    return (
        <p role="status" className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
            <Equalizer />
            {children}
        </p>
    );
}

export function EmptyState({ children }: { children: ReactNode }) {
    return (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed border-input bg-card/60 px-6 py-10 text-center">
            <Equalizer className="h-8 opacity-70" />
            <p className="max-w-md font-semibold">{children}</p>
        </div>
    );
}
