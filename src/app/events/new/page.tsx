"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/app/components/authentication";
import EventForm from "@/app/components/events/EventForm";
import { EventActionService, toEventPayload } from "@/api/eventActionApi";
import { clientAuthProvider } from "@/lib/authProvider";
import type { EventFormValues } from "@/types/eventForm";

export default function NewEventPage() {
    const router = useRouter();
    const { user } = useAuth();

    async function createEvent(values: EventFormValues) {
        const event = await new EventActionService(clientAuthProvider()).createEvent(toEventPayload(values));
        router.push(event.uri ?? "/events");
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center py-16 px-6 bg-white dark:bg-black sm:items-start sm:px-16">
                <h1 className="mb-6 text-2xl font-semibold">New event</h1>
                {!user && (
                    <p className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
                        You need to <Link href="/login" className="text-blue-600 underline">log in</Link> to create an event.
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
            </main>
        </div>
    );
}
