"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { categoryTone, chipClass, DateStamp } from "@/app/components/ui-kit/eventVisuals";
import { PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState, Equalizer, ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";
import { cn } from "@/lib/utils";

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

    const chatRef = useRef<HTMLDivElement>(null);

    // Like any chat, keep the newest message in view.
    useEffect(() => {
        const chat = chatRef.current;
        if (chat) chat.scrollTop = chat.scrollHeight;
    }, [comments.length]);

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
        return (
            <PageShell>
                <LoadingNote>Loading event details...</LoadingNote>
                <div aria-hidden="true" className="surface h-64 animate-pulse" />
            </PageShell>
        );
    }

    if (eventError || !event) {
        return (
            <PageShell width="medium">
                <Link href="/events" className="text-link w-fit text-sm">
                    Back to events
                </Link>
                <ErrorNote>{eventError ?? "An unexpected error occurred while loading this event."}</ErrorNote>
            </PageShell>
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

    const tone = subcategory ? categoryTone(subcategory.name) : "tone-violet";

    return (
        <PageShell>
            <Link href="/events" className="text-link w-fit text-sm">
                Back to events
            </Link>

            <div className="grid items-start gap-6 wrap-anywhere lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
                <article className={cn(tone, "surface overflow-hidden")}>
                    <header className="flex flex-col gap-5 border-t-4 border-t-(--tone) bg-[radial-gradient(130%_130%_at_0%_0%,color-mix(in_oklab,var(--tone)_28%,transparent),transparent_70%)] p-6 sm:flex-row sm:items-start sm:p-8">
                        <DateStamp dateTime={event.dateTime} />
                        <div className="grid min-w-0 gap-2">
                            <h1 className="eyebrow font-sans text-(--tone)">Event details</h1>
                            <h2 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">{event.title}</h2>
                        </div>
                    </header>

                    <div className="grid gap-6 p-6 sm:p-8">
                        <p className="text-lg leading-8 whitespace-pre-line">{event.description}</p>

                        <dl className="perforated grid gap-5 pt-6 sm:grid-cols-2">
                            <div>
                                <dt className="eyebrow text-muted-foreground">Date and time</dt>
                                <dd className="mt-1 font-bold">{dateTime}</dd>
                            </div>
                            <div>
                                <dt className="eyebrow text-muted-foreground">Address</dt>
                                <dd className="mt-1 font-bold">{event.address}</dd>
                            </div>
                            <div>
                                <dt className="eyebrow text-muted-foreground">Estimated cost</dt>
                                <dd className="mt-1 font-bold">{estimatedCost}</dd>
                            </div>
                            <div>
                                <dt className="eyebrow text-muted-foreground">Subcategory</dt>
                                <dd className="mt-1" role={subcategoryError ? "alert" : undefined}>
                                    <span className={cn(chipClass, tone)}>
                                        {subcategory?.name ?? subcategoryError ?? "Loading subcategory..."}
                                    </span>
                                </dd>
                            </div>
                            <div>
                                <dt className="eyebrow text-muted-foreground">Maximum participants</dt>
                                <dd className="mt-1 font-bold">{event.maxParticipants}</dd>
                            </div>
                            {event.created && (
                                <div>
                                    <dt className="eyebrow text-muted-foreground">Created</dt>
                                    <dd className="mt-1 font-bold">
                                        {new Intl.DateTimeFormat("en-GB", {
                                            dateStyle: "long",
                                            timeZone: "Europe/Madrid",
                                        }).format(new Date(event.created))}
                                    </dd>
                                </div>
                            )}
                        </dl>
                        <EventMap key={event.address} address={event.address} />
                    </div>
                </article>

                <section aria-labelledby="event-interactions"
                         className="surface grid gap-5 p-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                    <h2 id="event-interactions" className="text-2xl font-extrabold">Event interactions</h2>
                    <div className="grid gap-2">
                        <h3 className="eyebrow">Participation</h3>
                        <JoinButton event={event} user={user} />
                    </div>
                    {/* Hidden when neither control renders, so no empty heading is left behind. */}
                    <div className="perforated grid gap-3 pt-5 has-[>h3:only-child]:hidden">
                        <h3 className="eyebrow">Manage event</h3>
                        {canEdit && (
                            <Button variant="outline" asChild>
                                <Link href={`/events/${encodeURIComponent(id)}/edit`}>Edit event</Link>
                            </Button>
                        )}
                        <DeleteEventButton event={event} />
                        {showCreatorError && (
                            <ErrorNote>Could not verify the event creator; editing is unavailable.</ErrorNote>
                        )}
                    </div>
                    <div className="perforated grid gap-2 pt-5">
                        <h3 className="eyebrow">Report</h3>
                        {event.uri && <ReportButton targetKind="event" targetUri={event.uri} />}
                    </div>
                </section>

                <section aria-labelledby="event-comments" className="surface overflow-hidden">
                    <header className="flex items-center justify-between gap-3 border-b border-line bg-violet/15 px-5 py-4">
                        <div>
                            <h2 id="event-comments" className="text-lg font-extrabold">Comments</h2>
                            <p className="text-sm text-muted-foreground">The chat for people on this event</p>
                        </div>
                        <Equalizer />
                    </header>
                    <div ref={chatRef} className="max-h-[30rem] min-h-48 overflow-y-auto overscroll-contain p-4 sm:p-5">
                        {commentsLoading ? (
                            <LoadingNote>Loading comments...</LoadingNote>
                        ) : commentsError ? (
                            <ErrorNote>{commentsError}</ErrorNote>
                        ) : comments.length === 0 ? (
                            <EmptyState>No comments yet.</EmptyState>
                        ) : (
                            <ul className="grid gap-4">
                                {[...comments]
                                    .sort((a, b) => (a.created ?? "").localeCompare(b.created ?? ""))
                                    .map((comment, index) => (
                                        <li key={comment.uri ?? `${comment.created ?? "comment"}-${index}`} className="rise">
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
                    </div>
                    <div className="border-t border-line bg-paper/50 p-4">
                        <CommentForm
                            eventUri={eventUri}
                            onPosted={comment => setComments(current => [...current, comment])}
                        />
                    </div>
                </section>
            </div>
        </PageShell>
    );
}
