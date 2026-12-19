import Link from "next/link";
import { Button } from "@/components/ui/button";

const STICKERS = [
    { label: "Sport", className: "top-2 left-4 -rotate-12 bg-lime" },
    { label: "Culture", className: "top-24 right-2 rotate-6 bg-bubblegum" },
    { label: "Food", className: "top-40 left-0 rotate-3 bg-sun" },
    { label: "Music", className: "bottom-4 right-8 -rotate-6 bg-mint" },
    { label: "Trips", className: "bottom-14 left-10 rotate-12 bg-sky" },
];

const STEPS = [
    { title: "Discover", text: "Search by title, category or subcategory and see what is on.", tone: "bg-lime" },
    { title: "Join", text: "Save your place while there is still room.", tone: "bg-bubblegum" },
    { title: "Talk", text: "Comment on an event and ask before you show up.", tone: "bg-mint" },
];

export default function Home() {
    return (
        <main className="px-4 py-8 sm:px-6 sm:py-14">
            <div className="mx-auto grid w-full max-w-6xl gap-10">
                <section className="surface grid items-center gap-8 overflow-hidden p-6 sm:p-10 lg:grid-cols-[1.35fr_1fr]">
                    <div className="grid justify-items-start gap-6">
                        <p className="eyebrow -rotate-2 rounded-md border-2 border-ink bg-lime px-2.5 py-1">
                            VibeCheck · Lleida
                        </p>
                        <h1 className="text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-7xl">
                            Find your people and your next event.
                        </h1>
                        <p className="max-w-xl text-lg leading-8 text-muted-foreground">
                            Explore activities around Lleida, discover new interests, and meet other international students.
                        </p>
                        <Button size="lg" asChild>
                            <Link href="/events">Browse events</Link>
                        </Button>
                    </div>
                    <div aria-hidden="true" className="relative hidden h-80 lg:block">
                        <div className="absolute top-8 left-1/2 size-64 -translate-x-1/2 rounded-full border-2 border-ink bg-tangerine" />
                        {STICKERS.map(({ label, className }) => (
                            <span key={label}
                                  className={`absolute rounded-full border-2 border-ink px-5 py-2 font-display text-2xl font-extrabold shadow-hard ${className}`}>
                                {label}
                            </span>
                        ))}
                    </div>
                </section>

                <ol className="grid gap-5 md:grid-cols-3">
                    {STEPS.map(({ title, text, tone }, index) => (
                        <li key={title} className={`grid content-start gap-2 rounded-xl border-2 border-ink p-6 ${tone}`}>
                            <span className="eyebrow">Step {index + 1}</span>
                            <h2 className="text-3xl font-extrabold">{title}</h2>
                            <p className="font-medium">{text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </main>
    );
}
