"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/app/components/authentication";
import { errorMessageFor } from "@/app/components/events/EventForm";
import { EventActionService } from "@/api/eventActionApi";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";

type Props = { event: Event };

/** Delete button with a confirmation step. Shown only to the creator or an admin. */
export default function DeleteEventButton({ event }: Props) {
    const router = useRouter();
    const { user } = useAuth();
    const [creator, setCreator] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!user) return;
        new EventActionService(clientAuthProvider()).getCreatorUsername(event)
            .then(setCreator)
            .catch(() => setCreator(null));
    }, [user, event]);

    const canDelete = !!user && (user.admin === true || creator === user.username);
    if (!canDelete || !event.uri) return null;

    async function confirmDelete() {
        setDeleting(true);
        setError(null);
        try {
            await new EventActionService(clientAuthProvider()).deleteEvent(event.uri!);
            router.push("/events");
        } catch (e) {
            setError(errorMessageFor(e));
            setDeleting(false);
        }
    }

    return (
        <div className="grid gap-2">
            {!confirming ? (
                <Button type="button" variant="destructive" className="min-h-11"
                        onClick={() => setConfirming(true)}>
                    Delete event
                </Button>
            ) : (
                <div role="alertdialog" aria-labelledby="delete-title" className="grid gap-3 rounded-lg border-2 border-destructive bg-card p-4">
                    <p id="delete-title" className="text-sm font-medium">
                        Delete &ldquo;{event.title}&rdquo;? This cannot be undone.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="destructive" className="min-h-11"
                                disabled={deleting} onClick={confirmDelete}>
                            {deleting ? "Deleting…" : "Yes, delete"}
                        </Button>
                        <Button type="button" variant="outline" className="min-h-11"
                                disabled={deleting} onClick={() => setConfirming(false)}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
        </div>
    );
}
