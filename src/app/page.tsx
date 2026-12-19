import Link from "next/link";
import { Suspense } from "react";
import CommunitySection from "@/app/components/community/CommunitySection";
import { ArrowUpRight, Dumbbell, BookOpen, PartyPopper, Plane } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Equalizer } from "@/app/components/ui-kit/states";
import { cn } from "@/lib/utils";

// The categories the API always seeds.
const DOORS = [
    { name: "Party", text: "Lose your voice. Find your crew.", Icon: PartyPopper, tone: "tone-pink" },
    { name: "Trip", text: "Leave town with people you just met.", Icon: Plane, tone: "tone-cyan" },
    { name: "Sport", text: "Sweat now, celebrate later.", Icon: Dumbbell, tone: "tone-lime" },
    { name: "Study", text: "Panic together before the exam.", Icon: BookOpen, tone: "tone-violet" },
];

const TICKER = ["Tonight", "New faces", "Late plans", "Last spots", "No bad vibes", "Lleida after dark"];

const STEPS = [
    { title: "Discover", text: "Search by title, category or subcategory and see what is on." },
    { title: "Join", text: "Save your place while there is still room." },
    { title: "Talk", text: "Jump into the event chat and ask before you show up." },
];

export default function Home() {
    return (
        <main className="pb-16">
            <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-24 lg:grid-cols-[1.4fr_1fr]">
                <div className="stagger grid justify-items-start gap-7">
                    <p className="eyebrow text-lime">VibeCheck · Lleida</p>
                    <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-7xl">
                        The night is <span className="neon-text text-[#c89bff]">still young.</span>
                    </h1>
                    <p className="max-w-xl text-lg leading-8 text-muted-foreground">
                        Find your people and your next event: parties, trips and spontaneous plans with other international students.
                    </p>
                    <Button size="lg" asChild>
                        <Link href="/events">Browse events</Link>
                    </Button>
                </div>

                {/* Mirror ball and light rings. */}
                <div aria-hidden="true" className="relative mx-auto hidden size-80 place-items-center lg:grid">
                    <div className="spin-slow absolute inset-0 rounded-full border border-dashed border-violet">
                        <span className="absolute -top-2 left-1/2 size-4 rounded-full bg-lime shadow-glow" />
                    </div>
                    <div className="spin-slow absolute inset-8 rounded-full border border-dashed border-input [animation-direction:reverse]">
                        <span className="absolute top-1/2 -left-1.5 size-3 rounded-full bg-[#ff5cc8]" />
                    </div>
                    <div className="grid size-48 place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_32%_28%,#d9b8ff,#8b00e6_38%,#1b0830_75%)] shadow-glow-violet">
                        <Equalizer className="h-16 gap-2" />
                    </div>
                </div>
            </section>

            <div aria-hidden="true" className="-rotate-1 overflow-hidden bg-lime py-3 text-paper">
                <div className="marquee flex w-max">
                    {[0, 1].map(copy => (
                        <p key={copy} className="flex shrink-0 gap-8 pr-8 font-display text-sm font-extrabold uppercase">
                            {[...TICKER, ...TICKER].map((word, index) => <span key={index}>{word} ✦</span>)}
                        </p>
                    ))}
                </div>
            </div>

            <div className="mx-auto grid w-full max-w-6xl gap-16 px-4 pt-16 sm:px-6">
                <section aria-labelledby="doors" className="grid gap-6">
                    <h2 id="doors" className="text-2xl font-extrabold sm:text-3xl">Pick your door</h2>
                    <ul className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {DOORS.map(({ name, text, Icon, tone }) => (
                            <li key={name}>
                                <Link href={`/events?category=${name}`}
                                      className={cn(tone, "spot group grid h-full min-h-56 content-between gap-8 rounded-t-[6rem] rounded-b-2xl border border-line bg-card p-6 transition-[translate,border-color] duration-300 hover:-translate-y-2 hover:border-(--tone)")}>
                                    <Icon aria-hidden="true" className="mx-auto mt-4 size-10 text-(--tone) transition-transform duration-300 group-hover:scale-125" />
                                    <span className="grid gap-2">
                                        <span className="flex items-center justify-between font-display text-xl font-extrabold">
                                            {name}
                                            <ArrowUpRight aria-hidden="true" className="size-5 text-(--tone)" />
                                        </span>
                                        <span className="text-sm text-muted-foreground">{text}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                <Suspense fallback={<p role="status">Loading the community map…</p>}>
                    <CommunitySection />
                </Suspense>

                <ol className="grid gap-8 md:grid-cols-3">
                    {STEPS.map(({ title, text }, index) => (
                        <li key={title} className="grid content-start gap-3 border-t border-line pt-5">
                            <span className="font-display text-sm font-extrabold text-lime">0{index + 1}</span>
                            <h2 className="text-2xl font-extrabold">{title}</h2>
                            <p className="text-muted-foreground">{text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </main>
    );
}
