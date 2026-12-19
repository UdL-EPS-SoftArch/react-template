import { cn } from "@/lib/utils";

const TONES = ["bg-lime", "bg-bubblegum", "bg-mint", "bg-sun", "bg-sky"];

/** The same name always gets the same colour, so a category is recognisable across pages. */
export function categoryTone(name: string): string {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return TONES[hash % TONES.length];
}

export const chipClass = "inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-xs font-bold";

/** Calendar stub. Decorative: the full date is always written next to it. */
export function DateStamp({ dateTime }: { dateTime: string }) {
    const date = new Date(dateTime);
    const part = (options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Europe/Madrid" }).format(date);

    return (
        <div aria-hidden="true"
             className={cn("grid w-18 shrink-0 justify-items-center rounded-lg border-2 border-ink bg-card py-2 leading-none")}>
            <span className="eyebrow">{part({ month: "short" })}</span>
            <span className="font-display text-4xl font-extrabold">{part({ day: "numeric" })}</span>
            <span className="text-xs font-bold">{part({ weekday: "short" })}</span>
        </div>
    );
}
