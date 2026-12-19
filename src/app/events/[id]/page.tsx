"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { EventActionService } from "@/api/eventActionApi";
import { HalError, isHalError } from "@/api/halClient";
import CommentForm from "@/app/components/events/CommentForm";
import CommentItem from "@/app/components/events/CommentItem";
import DeleteEventButton from "@/app/components/events/DeleteEventButton";
import JoinButton from "@/app/components/events/JoinButton";
import EventMap from "@/app/components/events/EventMap";
import ReportButton from "@/app/components/events/ReportButton";
import { useAuth } from "@/app/components/authentication";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Comment } from "@/types/comment";
import type { Event } from "@/types/event";
import type { Subcategory } from "@/types/subcategory";

function eventErrorMessage(error: unknown): string {
    if (isHalError(error, 404)) return "This event could not be found.";
    if (isHalError(error, 403)) return "You do not have permission to view this event.";
    if (error instanceof HalError) {
        return error.detail
            ? `Could not load this event (HTTP ${error.status}): ${error.detail}`
            : `Could not load this event (HTTP ${error.status}).`;
    }
    if (error instanceof Error) return `Could not load this event: ${error.message}`;
    return "An unexpected error occurred while loading this event.";
}

export default function EventDetailPage() {
    const { id } = useParams<{ id: string }>();
    return <EventDetailContent key={id} id={id} />;
}

function EventDetailContent({ id }: { id: string }) {
    const { user } = useAuth();
    const [event, setEvent] = useState<Event | null>(null);
    const [subcategory, setSubcategory] = useState<Subcategory | null>(null);
    const [subcategoryError, setSubcategoryError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [eventError, setEventError] = useState<string | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [commentsLoading, setCommentsLoading] = useState(true);
    const [commentsError, setCommentsError] = useState<string | null>(null);
    const [creatorResult, setCreatorResult] = useState<{ eventUri: string; username: string } | null>(null);
    const [creatorError, setCreatorError] = useState<{ eventUri: string; username: string } | null>(null);

    useEffect(() => {
        let current = true;
        const service = new EventActionService(clientAuthProvider());

        service.getEventById(id)
            .then(async loadedEvent => {
                if (!current) return;
                setEvent(loadedEvent);
                setLoading(false);

                service.getEventSubcategory(loadedEvent)
                    .then(loadedSubcategory => {
                        if (current) setSubcategory(loadedSubcategory);
                    })
                    .catch(error => {
                        if (!current) return;
                        setSubcategoryError(
                            error instanceof HalError
                                ? `Could not load the event subcategory (HTTP ${error.status}).`
                                : "Could not load the event subcategory.",
                        );
                    });

                try {
                    const eventUri = loadedEvent.uri ?? `/events/${encodeURIComponent(id)}`;
                    const loadedComments = await service.getCommentsForEvent(eventUri);
                    if (current) setComments(loadedComments);
                } catch {
                    if (current) setCommentsError("Could not load comments.");
                } finally {
                    if (current) setCommentsLoading(false);
                }
            })
            .catch(error => {
                if (!current) return;
                setEventError(eventErrorMessage(error));
                setLoading(false);
                setCommentsLoading(false);
            });

        return () => {
            current = false;
        };
    }, [id]);

    useEffect(() => {
        let current = true;
        if (!event || !user || user.admin === true) return;
        const eventUri = event.uri ?? `/events/${encodeURIComponent(id)}`;

        new EventActionService(clientAuthProvider()).getCreatorUsername(event)
            .then(username => {
                if (current) setCreatorResult({ eventUri, username });
            })
            .catch(() => {
                if (current) setCreatorError({ eventUri, username: user.username });
            });

        return () => {
            current = false;
        };
    }, [event, id, user]);

    if (loading) {
        return <p role="status" className="p-8 text-sm text-zinc-600 dark:text-zinc-300">Loading event details...</p>;
    }

    if (eventError || !event) {
        return (
            <main className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black">
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                    <Link href="/events" className="w-fit text-sm text-blue-700 hover:underline dark:text-blue-400">
                        Back to events
                    </Link>
                    <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                        {eventError ?? "An unexpected error occurred while loading this event."}
                    </p>
                </div>
            </main>
        );
    }

    const eventUri = event.uri ?? `/events/${encodeURIComponent(id)}`;
    const dateTime = new Intl.DateTimeFormat("en-GB", {
        dateStyle: "long",
        timeStyle: "short",
        timeZone: "Europe/Madrid",
    }).format(new Date(event.dateTime));
    const estimatedCost = new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "EUR",
    }).format(event.estimatedCost);
    const canEdit = !!user && (
        user.admin === true ||
        (creatorResult?.eventUri === eventUri && creatorResult.username === user.username)
    );
    const showCreatorError = !!user && creatorError?.eventUri === eventUri && creatorError.username === user.username;

    return (
        <main className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                <Link href="/events" className="w-fit text-sm text-blue-700 hover:underline dark:text-blue-400">
                    Back to events
                </Link>
                <h1 className="text-3xl font-semibold text-zinc-950 dark:text-zinc-50">Event details</h1>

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
                            <dt className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Subcategory</dt>
                            <dd className="mt-1 text-zinc-900 dark:text-zinc-100" role={subcategoryError ? "alert" : undefined}>
                                {subcategory?.name ?? subcategoryError ?? "Loading subcategory..."}
                            </dd>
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
                    <EventMap key={event.address} address={event.address} />
                </article>

                <section aria-labelledby="event-interactions" className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
                    <h2 id="event-interactions" className="text-lg font-semibold">Event interactions</h2>
                    <div className="grid gap-6 sm:grid-cols-4">
                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Participation</h3>
                            <JoinButton event={event} user={user} />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Comments</h3>
                            <CommentForm
                                eventUri={eventUri}
                                onPosted={comment => setComments(current => [...current, comment])}
                            />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Manage event</h3>
                            {canEdit && (
                                <Link
                                    href={`/events/${encodeURIComponent(id)}/edit`}
                                    className="text-sm text-blue-700 underline hover:text-blue-900 dark:text-blue-400"
                                >
                                    Edit event
                                </Link>
                            )}
                            <DeleteEventButton event={event} />
                            {showCreatorError && (
                                <p role="alert" className="text-sm text-red-600">
                                    Could not verify the event creator; editing is unavailable.
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-sm font-medium">Report</h3>
                            {event.uri && <ReportButton targetKind="event" targetUri={event.uri} />}
                        </div>
                    </div>
                </section>

                <section aria-labelledby="event-comments" className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
                    <h2 id="event-comments" className="text-lg font-semibold">Comments</h2>
                    {commentsLoading ? (
                        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">Loading comments...</p>
                    ) : commentsError ? (
                        <p role="alert" className="text-sm text-red-600">{commentsError}</p>
                    ) : comments.length === 0 ? (
                        <p className="text-sm text-zinc-600 dark:text-zinc-300">No comments yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {comments.map((comment, index) => (
                                <li key={comment.uri ?? `${comment.created ?? "comment"}-${index}`}>
                                    <CommentItem
                                        comment={comment}
                                        onUpdated={updated => setComments(current =>
                                            current.map(item => item.uri === updated.uri ? updated : item))}
                                        onDeleted={commentUri => setComments(current =>
                                            current.filter(item => item.uri !== commentUri))}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </main>
    );
}
