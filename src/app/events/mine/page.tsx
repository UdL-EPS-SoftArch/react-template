import Link from "next/link";
import { UsersService } from "@/api/userApi";
import { EventDiscoveryService, pageNumber, type EventPage } from "@/api/eventDiscoveryApi";
import { isHalError } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import { EventList, EventPagination } from "../EventList";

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
        <main className="min-h-screen bg-zinc-50 px-4 py-10 dark:bg-black">
            <div className="mx-auto flex max-w-5xl flex-col gap-6">
                <h1 className="text-3xl font-semibold">My Events</h1>
                {failed ? (
                    <p role="alert">Could not load your events. Please try again.</p>
                ) : !result ? (
                    <p><Link className="underline" href="/login">Log in</Link> to see your events.</p>
                ) : (
                    <>
                        <nav aria-label="My event lists" className="flex gap-6 border-b">
                            {(["joined", "created"] as const).map(tab => (
                                <Link key={tab} href={tab === "joined" ? "/events/mine" : "/events/mine?view=created"}
                                      prefetch={false} aria-current={tab === view ? "page" : undefined}
                                      className="py-3 font-medium aria-[current=page]:border-b-2 aria-[current=page]:text-blue-600">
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
                            <p>You haven’t created any events yet. <Link className="underline" href="/events/new">Create an event</Link></p>
                        ) : (
                            <p>You haven’t joined any events yet. <Link className="underline" href="/events">Explore events</Link></p>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
