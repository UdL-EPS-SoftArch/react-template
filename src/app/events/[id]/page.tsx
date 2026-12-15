import Link from "next/link";
import { Suspense } from "react";
import { getHal, HalError, isHalError, mergeHal } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";

type EventDetailPageProps = {
    params: Promise<{ id: string }>;
};

export default function EventDetailPage({ params }: EventDetailPageProps) {
    return (
        <main className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                <Link href="/events" className="w-fit text-sm text-blue-700 hover:underline dark:text-blue-400">
                    Back to events
                </Link>
                <h1 className="text-3xl font-semibold text-zinc-950 dark:text-zinc-50">Event details</h1>
                <Suspense
                    fallback={
                        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
                            Loading event details...
                        </p>
                    }
                >
                    <EventDetails params={params} />
                </Suspense>
            </div>
        </main>
    );
}

async function EventDetails({ params }: EventDetailPageProps) {
    const { id } = await params;
    let event: Event;

    try {
        const resource = await getHal(`/events/${encodeURIComponent(id)}`, serverAuthProvider);
        event = mergeHal<Event>(resource);
    } catch (error) {
        let message: string;

        if (isHalError(error, 404)) {
            message = "This event could not be found.";
        } else if (isHalError(error, 403)) {
            message = "You do not have permission to view this event.";
        } else if (error instanceof HalError) {
            message = error.detail
                ? `Could not load this event (HTTP ${error.status}): ${error.detail}`
                : `Could not load this event (HTTP ${error.status}).`;
        } else if (error instanceof Error) {
            message = `Could not load this event: ${error.message}`;
        } else {
            message = "An unexpected error occurred while loading this event.";
        }

        return (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                {message}
            </p>
        );
    }

    const eventUri = event.uri ?? `/events/${id}`;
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
        <div className="flex flex-col gap-6">
            <article className="space-y-6 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
                <header className="space-y-3">
                    <h2 className="text-2xl font-semibold text-zinc-950 dark:text-zinc-50">{event.title}</h2>
                    <p className="text-zinc-700 dark:text-zinc-300">{event.description}</p>
                </header>

                <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Date and time</dt>
                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{dateTime}</dd>
                    </div>
                    <div>
                        <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Address</dt>
                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{event.address}</dd>
                    </div>
                    <div>
                        <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Estimated cost</dt>
                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{estimatedCost}</dd>
                    </div>
                    <div>
                        <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Maximum participants</dt>
                        <dd className="mt-1 text-zinc-900 dark:text-zinc-100">{event.maxParticipants}</dd>
                    </div>
                    {event.created && (
                        <div>
                            <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Created</dt>
                            <dd className="mt-1 text-zinc-900 dark:text-zinc-100">
                                {new Intl.DateTimeFormat("en-GB", {
                                    dateStyle: "long",
                                    timeZone: "Europe/Madrid",
                                }).format(new Date(event.created))}
                            </dd>
                        </div>
                    )}
                </dl>
            </article>

            <section
                aria-labelledby="part-c-integrations"
                className="space-y-4 rounded-xl border border-dashed border-zinc-300 p-6 dark:border-zinc-700"
            >
                <h2 id="part-c-integrations" className="text-lg font-semibold">
                    Event interactions
                </h2>
                {/* Part C props: JoinButton(eventUri, maxParticipants), CommentForm(eventUri), Edit/Delete actions(eventUri, eventId). */}
                <div className="grid gap-3 sm:grid-cols-3">
                    <div data-part-c-slot="join-button" data-event-uri={eventUri} data-max-participants={event.maxParticipants} className="rounded-lg bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
                        Part C: JoinButton mounts here.
                    </div>
                    <div data-part-c-slot="comment-form" data-event-uri={eventUri} className="rounded-lg bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
                        Part C: CommentForm mounts here.
                    </div>
                    <div data-part-c-slot="event-actions" data-event-uri={eventUri} data-event-id={id} className="rounded-lg bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
                        Part C: edit/delete actions mount here.
                    </div>
                </div>
            </section>
        </div>
    );
}
