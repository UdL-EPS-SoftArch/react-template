const TONES = {
    neutral: "bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100",
    good: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
    warning: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
    bad: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
};

export default function StatusBadge({ tone, children }: { tone: keyof typeof TONES; children: string }) {
    return (
        <span className={`w-fit shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
            {children}
        </span>
    );
}
