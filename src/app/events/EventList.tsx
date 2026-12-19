import Link from "next/link";
import { Clock, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoryTone, chipClass, DateStamp } from "@/app/components/ui-kit/eventVisuals";
import { cn } from "@/lib/utils";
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
        <nav aria-label="Event pages" className="flex flex-wrap items-center justify-center gap-4 text-sm font-bold">
            {result.page > 1 && <Button variant="outline" asChild>
                <Link href={href(result.page - 1)} rel="prev">Previous</Link></Button>}
            <span>Page {result.page} of {result.pages}</span>
            {result.page < result.pages && <Button variant="outline" asChild>
                <Link href={href(result.page + 1)} rel="next">Next</Link></Button>}
        </nav>
    );
}

export function EventList({ events }: { events: EventListEntry[] }) {
    return (
        <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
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
                    <li key={event.uri ?? `${event.title}-${event.dateTime}`}
                        className="group surface relative flex flex-col overflow-hidden transition-[translate,box-shadow] duration-200 wrap-anywhere focus-within:shadow-hard-lg hover:-translate-y-1 hover:shadow-hard-lg">
                        <div className={cn("flex items-start justify-between gap-3 border-b-2 border-ink p-4", categoryTone(subcategoryName))}>
                            <DateStamp dateTime={event.dateTime} />
                            <dl className="grid min-w-0 justify-items-end gap-2">
                                <div>
                                    <dt className="sr-only">Subcategory</dt>
                                    <dd className={cn(chipClass, "bg-card")}>{subcategoryName}</dd>
                                </div>
                                <div>
                                    <dt className="sr-only">Estimated cost</dt>
                                    <dd className={cn(chipClass, "bg-ink text-paper")}>{estimatedCost}</dd>
                                </div>
                            </dl>
                        </div>
                        <div className="grid flex-1 content-start gap-2 p-5">
                            <h2 className="text-2xl leading-tight font-extrabold">
                                {eventId ? (
                                    // The link stretches over the whole card (the li is its positioned parent).
                                    <Link href={`/events/${encodeURIComponent(eventId)}`}
                                          className="decoration-tangerine decoration-4 underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                                        {event.title}
                                    </Link>
                                ) : (
                                    event.title
                                )}
                            </h2>
                            <p className="line-clamp-3 text-muted-foreground">{event.description}</p>
                        </div>
                        <dl className="perforated mx-4 grid gap-2 py-4 text-sm font-semibold">
                            <div className="flex items-start gap-2">
                                <dt><Clock aria-hidden="true" className="mt-0.5 size-4" /><span className="sr-only">Date and time</span></dt>
                                <dd>{dateTime}</dd>
                            </div>
                            <div className="flex items-start gap-2">
                                <dt><MapPin aria-hidden="true" className="mt-0.5 size-4" /><span className="sr-only">Address</span></dt>
                                <dd className="min-w-0">{event.address}</dd>
                            </div>
                            <div className="flex items-start gap-2">
                                <dt><Users aria-hidden="true" className="mt-0.5 size-4" /><span className="sr-only">Maximum participants</span></dt>
                                <dd>{event.maxParticipants} <span className="text-muted-foreground">max spots</span></dd>
                            </div>
                        </dl>
                    </li>
                );
            })}
        </ul>
    );
}

export function EventListSkeleton() {
    return (
        <div aria-hidden="true" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map(index => (
                <div key={index} className="surface h-80 animate-pulse overflow-hidden">
                    <div className="h-28 border-b-2 border-ink bg-secondary" />
                    <div className="grid gap-3 p-5">
                        <div className="h-6 w-3/4 rounded bg-secondary" />
                        <div className="h-4 rounded bg-secondary" />
                        <div className="h-4 w-2/3 rounded bg-secondary" />
                    </div>
                </div>
            ))}
        </div>
    );
}
