const TONES = {
    neutral: "bg-card",
    good: "bg-mint",
    warning: "bg-sun",
    bad: "bg-destructive text-paper",
};

export default function StatusBadge({ tone, children }: { tone: keyof typeof TONES; children: string }) {
    return (
        <span className={`w-fit shrink-0 rounded-full border-2 border-line px-2.5 py-0.5 text-xs font-bold ${TONES[tone]}`}>
            {children}
        </span>
    );
}
