"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import EditEventForm from "@/app/components/events/EditEventForm";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";

export default function EditEventPage() {
    const { id } = useParams<{ id: string }>();

    return (
        <PageShell width="medium">
            <Link href={`/events/${id}`} className="text-link w-fit text-sm">← Back to event</Link>
            <PageHeader eyebrow="Host tools" title="Edit event" />
            <Card className="w-full">
                <CardHeader>
                    <CardTitle>Event details</CardTitle>
                </CardHeader>
                <CardContent>
                    <EditEventForm eventId={id} />
                </CardContent>
            </Card>
        </PageShell>
    );
}
