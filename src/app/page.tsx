import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
    return (
        <main className="min-h-[calc(100vh-4rem)] bg-zinc-50 px-4 py-16 font-sans dark:bg-black sm:py-24">
            <section className="mx-auto flex w-full max-w-5xl flex-col items-start gap-6 rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-12">
                <p className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                    VibeCheck · Barcelona
                </p>
                <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl">
                    Find your people and your next event.
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
                    Explore activities around Barcelona, discover new interests, and meet other international students.
                </p>
                <Button size="lg" className="h-11" asChild>
                    <Link href="/events">Browse events</Link>
                </Button>
            </section>
        </main>
    );
}
