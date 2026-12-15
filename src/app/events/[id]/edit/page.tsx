"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import EditEventForm from "@/app/components/events/EditEventForm";

export default function EditEventPage() {
    const { id } = useParams<{ id: string }>();

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center py-16 px-6 bg-white dark:bg-black sm:items-start sm:px-16">
                <Link href={`/events/${id}`} className="mb-4 text-sm text-blue-600 hover:underline">← Back to event</Link>
                <h1 className="mb-6 text-2xl font-semibold">Edit event</h1>
                <Card className="w-full">
                    <CardHeader>
                        <CardTitle>Event details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <EditEventForm eventId={id} />
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
