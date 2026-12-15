import Link from "next/link";
import { Suspense } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getHal, HalError, isHalError, mergeHalArray } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";
import type { Category } from "@/types/category";

type EventsPageProps = {
    searchParams: Promise<{
        keyword?: string | string[];
        category?: string | string[];
    }>;
};

export default function EventsPage({ searchParams }: EventsPageProps) {
    return (
        <main className="min-h-screen bg-zinc-50 px-4 py-10 font-sans dark:bg-black">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
                <header className="space-y-2">
                    <h1 className="text-3xl font-semibold text-zinc-950 dark:text-zinc-50">Explore events</h1>
                    <p className="text-zinc-600 dark:text-zinc-400">
                        Discover activities around Lleida and plan trips to other destinations with fellow students.
                    </p>
                </header>
                <Suspense
                    fallback={
                        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
                            Loading event filters and results...
                        </p>
                    }
                >
                    <EventExplorer searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

async function EventExplorer({ searchParams }: EventsPageProps) {
    const params = await searchParams;
    const keyword = firstQueryValue(params.keyword);
    const requestedCategory = firstQueryValue(params.category);
    let categories: Category[] = [];
    let events: Event[] = [];
    let selectedCategory: Category | undefined;
    let invalidCategory = false;
    let errorMessage: string | undefined;

    try {
        const categoryCollection = await getHal("/categories", serverAuthProvider);
        categories = mergeHalArray<Category>(categoryCollection.embeddedArray("categories") || []);
        selectedCategory = categories.find(
            (category) => category.name.toLocaleLowerCase() === requestedCategory.toLocaleLowerCase(),
        );
        invalidCategory = Boolean(requestedCategory && !selectedCategory);

        if (!invalidCategory) {
            const eventCollection = await getHal(
                getEventsPath(keyword, selectedCategory?.name ?? ""),
                serverAuthProvider,
            );
            events = mergeHalArray<Event>(eventCollection.embeddedArray("events") || []);
        }
    } catch (error) {
        if (isHalError(error, 403)) {
            errorMessage = "You do not have permission to view event data.";
        } else if (error instanceof HalError) {
            errorMessage = error.detail
                ? `Could not load event data (HTTP ${error.status}): ${error.detail}`
                : `Could not load event data (HTTP ${error.status}).`;
        } else if (error instanceof Error) {
            errorMessage = `Could not load event data: ${error.message}`;
        } else {
            errorMessage = "An unexpected error occurred while loading event data.";
        }
    }

    if (errorMessage) {
        return (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                {errorMessage}
            </p>
        );
    }

    if (invalidCategory) {
        return (
            <>
                <EventFilters categories={categories} keyword={keyword} />
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    That category is not available. Choose a category from the list and search again.
                </p>
            </>
        );
    }

    return (
        <>
            <EventFilters
                categories={categories}
                keyword={keyword}
                selectedCategory={selectedCategory?.name ?? ""}
            />
            <p role="status" aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
                Found {events.length} {events.length === 1 ? "event" : "events"}
                {keyword ? ` for "${keyword}"` : ""}
                {selectedCategory ? ` in ${selectedCategory.name}` : ""}.
            </p>
            {events.length === 0 ? (
                <p className="rounded-lg border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    {keyword || selectedCategory
                        ? "No events match your search. Try another keyword or category."
                        : "No events are available yet. Check back soon."}
                </p>
            ) : (
                <EventList events={events} />
            )}
        </>
    );
}

function EventFilters({
    categories,
    keyword,
    selectedCategory = "",
}: {
    categories: Category[];
    keyword: string;
    selectedCategory?: string;
}) {
    return (
        <form action="/events" method="get" className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.65fr)_auto] sm:items-end">
                <div className="space-y-2">
                    <label htmlFor="event-keyword" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        Keyword (event title)
                    </label>
                    <Input
                        id="event-keyword"
                        type="search"
                        name="keyword"
                        defaultValue={keyword}
                        placeholder="e.g. running"
                        autoComplete="off"
                        aria-describedby="event-search-help"
                        className="h-11"
                    />
                </div>
                <div className="space-y-2">
                    <label htmlFor="event-category" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        Category
                    </label>
                    <select
                        id="event-category"
                        name="category"
                        defaultValue={selectedCategory}
                        className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    >
                        <option value="">All categories</option>
                        {categories.map((category) => (
                            <option key={category.uri ?? category.name} value={category.name}>
                                {category.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button type="submit" className="h-11">
                        Search events
                    </Button>
                    {(keyword || selectedCategory) && (
                        <Button variant="outline" className="h-11" asChild>
                            <Link href="/events">Clear filters</Link>
                        </Button>
                    )}
                </div>
            </div>
            <p id="event-search-help" className="text-sm text-zinc-600 dark:text-zinc-400">
                Search matches event titles. You can combine a keyword with a category.
            </p>
        </form>
    );
}

function EventList({ events }: { events: Event[] }) {
    return (
        <ul className="grid gap-4 md:grid-cols-2">
            {events.map((event) => {
                const eventId = event.uri?.split("/").filter(Boolean).pop();
                const dateTime = new Intl.DateTimeFormat("en-GB", {
                    dateStyle: "long",
                    timeStyle: "short",
                    timeZone: "Europe/Madrid",
                }).format(new Date(event.dateTime));
                const estimatedCost = new Intl.NumberFormat("en-GB", {
                    style: "currency",
                    currency: "EUR",
                }).format(event.estimatedCost);

                return (
                    <li key={event.uri ?? `${event.title}-${event.dateTime}`}>
                        <Card className="h-full border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950">
                            <CardHeader>
                                <CardTitle className="text-xl">
                                    {eventId ? (
                                        <Link href={`/events/${encodeURIComponent(eventId)}`} className="hover:underline">
                                            {event.title}
                                        </Link>
                                    ) : (
                                        event.title
                                    )}
                                </CardTitle>
                                <CardDescription>{event.description}</CardDescription>
                                <dl className="grid gap-3 pt-2 text-sm sm:grid-cols-2">
                                    <div>
                                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Date and time</dt>
                                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{dateTime}</dd>
                                    </div>
                                    <div>
                                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Address</dt>
                                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{event.address}</dd>
                                    </div>
                                    <div>
                                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Estimated cost</dt>
                                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{estimatedCost}</dd>
                                    </div>
                                    <div>
                                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Maximum participants</dt>
                                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{event.maxParticipants}</dd>
                                    </div>
                                </dl>
                            </CardHeader>
                        </Card>
                    </li>
                );
            })}
        </ul>
    );
}

function firstQueryValue(value: string | string[] | undefined): string {
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function getEventsPath(keyword: string, category: string): string {
    if (keyword && category) {
        const params = new URLSearchParams({ keyword, category });
        return `/events/search/findByTitleContainingIgnoreCaseAndSubcategory_Category_NameIgnoreCase?${params}`;
    }

    if (keyword) {
        const params = new URLSearchParams({ keyword });
        return `/events/search/findByTitleContainingIgnoreCase?${params}`;
    }

    if (category) {
        const params = new URLSearchParams({ name: category });
        return `/events/search/findBySubcategory_Category_NameIgnoreCase?${params}`;
    }

    return "/events";
}
