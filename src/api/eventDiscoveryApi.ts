import { getHal, mergeHal, mergeHalArray } from "./halClient";
import { EventActionService } from "./eventActionApi";
import type { AuthProvider } from "@/lib/authProvider";
import type { Event } from "@/types/event";
import type { Subcategory } from "@/types/subcategory";
import type { User } from "@/types/user";

const PAGE_SIZE = 10;

export type EventListEntry = {
    event: Event;
    subcategoryUri: string;
    subcategoryName: string;
};

export type EventPage = {
    entries: EventListEntry[];
    page: number;
    pages: number;
    total: number;
};

export function pageNumber(value?: string | string[]) {
    const n = Number(Array.isArray(value) ? value[0] : value);
    return Number.isSafeInteger(n) && n > 0 && n <= 214748364 ? n : 1;
}

export class EventDiscoveryService {
    constructor(private auth: AuthProvider) {}

    private async describe(event: Event): Promise<EventListEntry> {
        const relation = await getHal(event.link("subcategory").href, this.auth);
        const subcategory = mergeHal<Subcategory>(relation);
        if (!subcategory.uri) throw new Error("Missing event subcategory URI.");
        return { event, subcategoryUri: subcategory.uri, subcategoryName: subcategory.name };
    }

    // The collection and creator finder return Spring pages. The other finders return lists.
    async list(path: string, requested: number, subcategoryUri?: string): Promise<EventPage> {
        const paged = path === "/events" || path.startsWith("/events/search/findByCreator?");
        const separator = path.includes("?") ? "&" : "?";
        const url = paged ? path + separator + `page=${requested - 1}&size=${PAGE_SIZE}&sort=id,desc` : path;
        const collection = await getHal(url, this.auth);
        const all = mergeHalArray<Event>(collection.embeddedArray("events") || []);
        const metadata = (collection as { page?: { totalElements: number } }).page;
        let filtered: EventListEntry[] | undefined;
        if (subcategoryUri) {
            // Subcategory is a HAL association. Resolve it before counting matching rows.
            filtered = [];
            for (let i = 0; i < all.length; i += PAGE_SIZE) {
                const batch = await Promise.all(all.slice(i, i + PAGE_SIZE).map(event => this.describe(event)));
                filtered.push(...batch.filter(row => row.subcategoryUri === subcategoryUri));
            }
        }
        const total = filtered?.length ?? metadata?.totalElements ?? all.length;
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const page = Math.min(requested, pages);
        if (paged && requested > pages && total > 0) return this.list(path, page);
        const start = (page - 1) * PAGE_SIZE;
        const rows = paged ? all : all.slice(start, start + PAGE_SIZE);
        const entries = filtered ? filtered.slice(start, start + PAGE_SIZE)
            : await Promise.all(rows.map(event => this.describe(event)));
        return { entries, page, pages, total };
    }

    async mine(user: User, view: "joined" | "created", requested: number): Promise<EventPage> {
        if (view === "created") {
            const creator = encodeURIComponent(user.uri ?? "/users/" + user.username);
            return this.list("/events/search/findByCreator?user=" + creator, requested);
        }

        // The current API's participant finder returns HTTP 500. Use the same
        // authenticated relation as JoinButton, in bounded batches on the server.
        const service = new EventActionService(this.auth);
        const joined: Event[] = [];
        for (let index = 0; ; index++) {
            const collection = await getHal(`/events?page=${index}&size=${PAGE_SIZE}&sort=id,desc`, this.auth);
            const batch = mergeHalArray<Event>(collection.embeddedArray("events") || []);
            const matches = await Promise.all(batch.map(async event => {
                if (!event.uri) throw new Error("Missing event URI.");
                const participants = await service.getParticipants(event.uri);
                return participants.some(person => person.username === user.username);
            }));
            joined.push(...batch.filter((_, i) => matches[i]));
            if (!collection.link("next")) break;
        }
        const pages = Math.max(1, Math.ceil(joined.length / PAGE_SIZE));
        const page = Math.min(requested, pages);
        const entries = await Promise.all(joined.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
            .map(event => this.describe(event)));
        return { entries, page, pages, total: joined.length };
    }
}
