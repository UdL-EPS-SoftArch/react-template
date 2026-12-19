"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EventActionService } from "@/api/eventActionApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";
import type { User } from "@/types/user";

type Props = {
    event: Event;
    /** Current user, or null when logged out. */
    user: User | null;
    /** Called with the new participant count after a join or leave. */
    onChanged?: (participantCount: number) => void;
};

function messageFor(error: unknown): string {
    if (isHalError(error, 409)) return "This event is full.";
    if (isHalError(error, 401) || isHalError(error, 403)) return "You must be logged in to join events.";
    if (isHalError(error, 404)) return "This event no longer exists.";
    return "Something went wrong. Please try again.";
}

export default function JoinButton({ event, user, onChanged }: Props) {
    const [participants, setParticipants] = useState<User[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        if (!event.uri) return;
        const list = await new EventActionService(clientAuthProvider()).getParticipants(event.uri);
        setParticipants(list);
        return list;
    }, [event.uri]);

    useEffect(() => {
        if (!user || !event.uri) return;
        new EventActionService(clientAuthProvider()).getParticipants(event.uri)
            .then(setParticipants)
            .catch(() => setError("Could not load participants."));
    }, [user, event.uri]);

    if (!user) {
        return (
            <p className="text-sm text-muted-foreground">
                <Link href="/login" className="text-link">Log in</Link> to join this event.
            </p>
        );
    }
    if (!participants) {
        return error
            ? <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>
            : <p role="status" className="text-sm text-muted-foreground">Loading…</p>;
    }

    const joined = participants.some(p => p.username === user.username);
    const full = !joined && participants.length >= event.maxParticipants;

    async function toggle() {
        if (!event.uri || !user?.uri) return;
        setBusy(true);
        setError(null);
        const service = new EventActionService(clientAuthProvider());
        try {
            if (joined) await service.leaveEvent(event.uri, user.username);
            else await service.joinEvent(event.uri, user.uri);
            const list = await refresh();
            if (list) onChanged?.(list.length);
        } catch (e) {
            setError(messageFor(e));
            // Another user may have taken the last place: show the real state.
            await refresh().catch(() => undefined);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="grid gap-2">
            <Button type="button" className="min-h-11" variant={joined ? "outline" : "default"}
                    disabled={busy || full} onClick={toggle}>
                {full ? "Event full" : joined ? "Leave event" : "Join event"}
            </Button>
            <p className="text-sm font-bold">
                {participants.length} / {event.maxParticipants} participants
            </p>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full transition-[width] duration-700", full ? "bg-destructive" : "bg-lime shadow-glow")}
                     style={{ width: `${Math.min(100, (participants.length / event.maxParticipants) * 100)}%` }} />
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
        </div>
    );
}
