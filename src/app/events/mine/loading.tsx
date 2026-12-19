import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";
import { LoadingNote } from "@/app/components/ui-kit/states";
import { EventListSkeleton } from "../EventList";

export default function Loading() {
    return (
        <PageShell>
            <PageHeader eyebrow="Your plans" title="My Events" />
            <LoadingNote>Loading your events…</LoadingNote>
            <EventListSkeleton />
        </PageShell>
    );
}
