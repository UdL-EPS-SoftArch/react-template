"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/app/components/authentication";
import EventForm from "@/app/components/events/EventForm";
import { EventActionService, toEventPayload } from "@/api/eventActionApi";
import { clientAuthProvider } from "@/lib/authProvider";
import type { EventFormValues } from "@/types/eventForm";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";

export default function NewEventPage() {
    const router = useRouter();
    const { user } = useAuth();

    async function createEvent(values: EventFormValues) {
        const event = await new EventActionService(clientAuthProvider()).createEvent(toEventPayload(values));
        router.push(event.uri ?? "/events");
    }

    return (
        <PageShell width="medium">
            <PageHeader eyebrow="Host something" title="New event">
                Say what, where and when. Others can join as soon as you publish it.
            </PageHeader>
            {!user && (
                <p className="rounded-lg border-2 border-line bg-sun px-4 py-3 font-semibold">
                    You need to <Link href="/login" className="underline underline-offset-4">log in</Link> to create an event.
                </p>
            )}
            <Card className="w-full">
                <CardHeader>
                    <CardTitle>Event details</CardTitle>
                </CardHeader>
                <CardContent>
                    <EventForm submitLabel="Create event" submittingLabel="Creating…" onSubmit={createEvent} />
                </CardContent>
            </Card>
        </PageShell>
    );
}
