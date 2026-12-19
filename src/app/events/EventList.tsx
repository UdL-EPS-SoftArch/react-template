import Link from "next/link";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { EventListEntry, EventPage } from "@/api/eventDiscoveryApi";

export function EventPagination({ result, path, filters }: {
    result: EventPage;
    path: string;
    filters: Record<string, string>;
}) {
    if (result.pages <= 1) return null;
    function href(page: number) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
        if (page > 1) params.set("page", String(page));
        return params.size ? path + "?" + params : path;
    }
    return (
        <nav aria-label="Event pages" className="flex items-center justify-center gap-5 text-sm">
            {result.page > 1 && <Link className="py-3 text-blue-600 underline dark:text-blue-400"
                href={href(result.page - 1)} rel="prev">Previous</Link>}
            <span>Page {result.page} of {result.pages}</span>
            {result.page < result.pages && <Link className="py-3 text-blue-600 underline dark:text-blue-400"
                href={href(result.page + 1)} rel="next">Next</Link>}
        </nav>
    );
}

export function EventList({ events }: { events: EventListEntry[] }) {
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
