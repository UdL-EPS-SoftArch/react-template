const TONES = ["tone-lime", "tone-violet", "tone-pink", "tone-cyan", "tone-amber"];

/** The same name always gets the same light, so a category is recognisable across pages. */
export function categoryTone(name: string): string {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return TONES[hash % TONES.length];
}

export const chipClass = "inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-(--tone,var(--input)) px-3 py-1 text-xs font-bold text-(--tone,var(--foreground))";

/** Calendar stub. Decorative: the full date is always written next to it. */
export function DateStamp({ dateTime }: { dateTime: string }) {
    const date = new Date(dateTime);
    const part = (options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Europe/Madrid" }).format(date);

    return (
        <div aria-hidden="true"
             className="grid w-20 shrink-0 justify-items-center gap-1 rounded-2xl border border-(--tone,var(--input)) bg-paper/70 py-3 leading-none">
            <span className="eyebrow text-(--tone,var(--primary))">{part({ month: "short" })}</span>
            <span className="font-display text-3xl font-extrabold">{part({ day: "numeric" })}</span>
            <span className="text-xs font-bold text-muted-foreground">{part({ weekday: "short" })}</span>
        </div>
    );
}
