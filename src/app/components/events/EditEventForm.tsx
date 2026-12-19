"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import EventForm from "@/app/components/events/EventForm";
import { EventActionService, toEventPatch, toFormValues } from "@/api/eventActionApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import type { EventFormValues } from "@/types/eventForm";
import { ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";

type Props = { eventId: string };

export default function EditEventForm({ eventId }: Props) {
    const router = useRouter();
    const [initial, setInitial] = useState<EventFormValues | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        const service = new EventActionService(clientAuthProvider());
        service.getEventById(eventId)
            .then(async event => setInitial(toFormValues(event, await service.getEventSubcategoryUri(event))))
            .catch(e => setLoadError(isHalError(e, 404) ? "This event does not exist." : "Could not load the event."));
    }, [eventId]);

    async function save(values: EventFormValues) {
        if (!initial) return;
        const patch = toEventPatch(values, initial);
        if (Object.keys(patch).length > 0) {
            await new EventActionService(clientAuthProvider()).updateEvent(eventId, patch);
        }
        router.push(`/events/${eventId}`);
    }

    if (loadError) return <ErrorNote>{loadError}</ErrorNote>;
    if (!initial) return <LoadingNote>Loading event…</LoadingNote>;
    return <EventForm defaultValues={initial} submitLabel="Save changes" submittingLabel="Saving…" onSubmit={save} />;
}
