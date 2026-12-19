import Link from "next/link";
import { UsersService } from "@/api/userApi";
import { EventDiscoveryService, pageNumber, type EventPage } from "@/api/eventDiscoveryApi";
import { isHalError } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import { EventList, EventPagination } from "../EventList";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState, ErrorNote } from "@/app/components/ui-kit/states";

type Props = { searchParams: Promise<{ view?: string; page?: string | string[] }> };

export default async function MyEvents({ searchParams }: Props) {
    const params = await searchParams;
    const view = params.view === "created" ? "created" : "joined";
    let result: EventPage | undefined;
    let failed = false;
    try {
        const user = await new UsersService(serverAuthProvider).getCurrentUser();
        if (user) {
            result = await new EventDiscoveryService(serverAuthProvider).mine(user, view, pageNumber(params.page));
        }
    } catch (error) {
        failed = !isHalError(error, 401);
    }

    return (
        <PageShell>
            <PageHeader eyebrow="Your plans" title="My Events" />
            {failed ? (
                <ErrorNote>Could not load your events. Please try again.</ErrorNote>
            ) : !result ? (
                <EmptyState><Link className="text-link" href="/login">Log in</Link> to see your events.</EmptyState>
            ) : (
                <>
                    <nav aria-label="My event lists" className="flex w-fit gap-1 rounded-full border-2 border-line bg-card p-1">
                        {(["joined", "created"] as const).map(tab => (
                            <Link key={tab} href={tab === "joined" ? "/events/mine" : "/events/mine?view=created"}
                                  prefetch={false} aria-current={tab === view ? "page" : undefined}
                                  className="inline-flex min-h-11 items-center rounded-full px-6 font-bold transition-colors hover:bg-violet/30 aria-[current=page]:bg-lime aria-[current=page]:text-paper">
                                {tab === "joined" ? "Joined" : "Created"}
                            </Link>
                        ))}
                    </nav>
                    {result.total > 0 ? (
                        <>
                            <EventList events={result.entries} />
                            <EventPagination result={result} path="/events/mine" filters={{ view }} />
                        </>
                    ) : view === "created" ? (
                        <EmptyState>You haven’t created any events yet. <Link className="text-link" href="/events/new">Create an event</Link></EmptyState>
                    ) : (
                        <EmptyState>You haven’t joined any events yet. <Link className="text-link" href="/events">Explore events</Link></EmptyState>
                    )}
                </>
            )}
        </PageShell>
    );
}
