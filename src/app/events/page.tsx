import Link from "next/link";
import { Suspense } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getHal, HalError, isHalError, mergeHalArray } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";
import type { Category } from "@/types/category";
import type { Subcategory } from "@/types/subcategory";
import EventFilters, { type EventCategoryOption, type EventSubcategoryOption } from "./EventFilters";

type EventsPageProps = {
    searchParams: Promise<{
        keyword?: string | string[];
        category?: string | string[];
        subcategory?: string | string[];
    }>;
};

type EventListEntry = {
    event: Event;
    subcategoryUri: string;
    subcategoryName: string;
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
    const requestedSubcategoryUri = firstQueryValue(params.subcategory);
    let categories: EventCategoryOption[] = [];
    let subcategories: EventSubcategoryOption[] = [];
    let events: EventListEntry[] = [];
    let selectedCategory: EventCategoryOption | undefined;
    let selectedSubcategory: EventSubcategoryOption | undefined;
    let invalidCategory = false;
    let invalidSubcategory = false;
    let errorMessage: string | undefined;

    try {
        const [categoryCollection, loadedSubcategories] = await Promise.all([
            getHal("/categories", serverAuthProvider),
            loadSubcategoryOptions(),
        ]);
        categories = mergeHalArray<Category>(categoryCollection.embeddedArray("categories") || [])
            .map((category) => ({ name: category.name, uri: category.uri }));
        subcategories = loadedSubcategories;
        selectedCategory = categories.find(
            (category) => category.name.toLocaleLowerCase() === requestedCategory.toLocaleLowerCase(),
        );
        invalidCategory = Boolean(requestedCategory && !selectedCategory);
        selectedSubcategory = subcategories.find((subcategory) => subcategory.uri === requestedSubcategoryUri);
        invalidSubcategory = Boolean(
            requestedSubcategoryUri &&
            (!selectedSubcategory ||
                (selectedCategory &&
                    selectedSubcategory.categoryName.toLocaleLowerCase() !== selectedCategory.name.toLocaleLowerCase())),
        );

        if (!invalidCategory && !invalidSubcategory) {
            const eventCollection = await getHal(
                getEventsPath(keyword, selectedCategory?.name ?? selectedSubcategory?.categoryName ?? ""),
                serverAuthProvider,
            );
            const loadedEvents = mergeHalArray<Event>(eventCollection.embeddedArray("events") || []);
            const subcategoryByUri = new Map(subcategories.map((subcategory) => [subcategory.uri, subcategory]));
            events = await Promise.all(loadedEvents.map(async (event) => {
                const relation = await getHal(event.link("subcategory").href, serverAuthProvider);
                const subcategory = mergeHalArray<Subcategory>([relation])[0];
                if (!subcategory.uri) {
                    throw new Error(`The subcategory for event "${event.title}" has no URI.`);
                }
                return {
                    event,
                    subcategoryUri: subcategory.uri,
                    subcategoryName: subcategoryByUri.get(subcategory.uri)?.name ?? subcategory.name,
                };
            }));
            if (selectedSubcategory) {
                events = events.filter((entry) => entry.subcategoryUri === selectedSubcategory?.uri);
            }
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
                <EventFilters
                    key={`${requestedCategory}:${requestedSubcategoryUri}`}
                    categories={categories}
                    subcategories={subcategories}
                    keyword={keyword}
                />
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    That category is not available. Choose a category from the list and search again.
                </p>
            </>
        );
    }

    if (invalidSubcategory) {
        return (
            <>
                <EventFilters
                    key={`${selectedCategory?.name ?? ""}:${requestedSubcategoryUri}`}
                    categories={categories}
                    subcategories={subcategories}
                    keyword={keyword}
                    selectedCategory={selectedCategory?.name ?? ""}
                />
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    That subcategory is not available for the selected category. Choose a subcategory from the list and search again.
                </p>
            </>
        );
    }

    return (
        <>
            <EventFilters
                key={`${selectedCategory?.name ?? ""}:${selectedSubcategory?.uri ?? ""}`}
                categories={categories}
                subcategories={subcategories}
                keyword={keyword}
                selectedCategory={selectedCategory?.name ?? ""}
                selectedSubcategoryUri={selectedSubcategory?.uri ?? ""}
            />
            <p role="status" aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
                Found {events.length} {events.length === 1 ? "event" : "events"}
                {keyword ? ` for "${keyword}"` : ""}
                {selectedSubcategory
                    ? ` in ${selectedSubcategory.categoryName} / ${selectedSubcategory.name}`
                    : selectedCategory
                        ? ` in ${selectedCategory.name}`
                        : ""}.
            </p>
            {events.length === 0 ? (
                <p className="rounded-lg border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    {keyword || selectedCategory || selectedSubcategory
                        ? "No events match your search. Try another keyword, category, or subcategory."
                        : "No events are available yet. Check back soon."}
                </p>
            ) : (
                <EventList events={events} />
            )}
        </>
    );
}

async function loadSubcategoryOptions(): Promise<EventSubcategoryOption[]> {
    const collection = await getHal("/subcategories?size=200", serverAuthProvider);
    const subcategories = mergeHalArray<Subcategory>(collection.embeddedArray("subcategories") || []);

    return Promise.all(subcategories.map(async (subcategory) => {
        if (!subcategory.uri) {
            throw new Error(`Subcategory "${subcategory.name}" has no URI.`);
        }
        const categoryResource = await getHal(subcategory.link("category").href, serverAuthProvider);
        const category = mergeHalArray<Category>([categoryResource])[0];
        return {
            uri: subcategory.uri,
            name: subcategory.name,
            categoryName: category.name,
        };
    }));
}

function EventList({ events }: { events: EventListEntry[] }) {
    return (
        <ul className="grid gap-4 md:grid-cols-2">
            {events.map(({ event, subcategoryName }) => {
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
                                        <dt className="font-medium text-zinc-500 dark:text-zinc-400">Subcategory</dt>
                                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{subcategoryName}</dd>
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
