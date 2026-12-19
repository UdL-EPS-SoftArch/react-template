import { deleteHal, getHal, isHalError, mergeHal, mergeHalArray, sendUriList } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";
import type { Comment } from "@/types/comment";
import type { Event } from "@/types/event";
import type { Report } from "@/types/report";
import type { User } from "@/types/user";

export type ReportTarget =
    | { kind: "event"; uri: string; title: string; description: string; creator: string | null }
    | { kind: "comment"; uri: string; content: string; author: string | null; eventTitle: string | null };

export type ReportedItem = {
    uri: string;
    created: string | null;
    reporter: string | null;
    /** Null when the content was deleted while the report was being read. */
    target: ReportTarget | null;
};

/** One server page. The hrefs are the HAL links, and undefined when there is no such page. */
export type Page<T> = {
    items: T[];
    /** Starts at 1. */
    number: number;
    totalPages: number;
    self: string;
    prev?: string;
    next?: string;
};

export type UserFilter = { text: string; status: "all" | "active" | "suspended" };

const PAGE_QUERY = "page=0&size=10&sort=id";

/** First page of the reports, oldest first. */
export const REPORTS_PATH = `/reports?${PAGE_QUERY}`;

/** First page of the users that match the filter. Only admins can use the search. */
export function usersPath({ text, status }: UserFilter): string {
    const params = new URLSearchParams({ text });
    if (status !== "all") {
        params.set("suspended", String(status === "suspended"));
        return `/users/search/findByIdContainingIgnoreCaseAndSuspended?${params}&${PAGE_QUERY}`;
    }
    return text ? `/users/search/findByIdContainingIgnoreCase?${params}&${PAGE_QUERY}` : `/users?${PAGE_QUERY}`;
}

export class AdminService {
    constructor(private authProvider: AuthProvider) {
    }

    /** One page of reports with their reporter and target. */
    async getReports(path: string): Promise<Page<ReportedItem>> {
        const page = await this.getPage<Report>(path, "reports");
        const items = await Promise.all(page.items.map(async report => ({
            uri: report.uri!,
            created: report.created ?? null,
            reporter: await this.getUsername(report.link("reporter").href),
            target: await this.getTarget(report),
        })));
        return { ...page, items };
    }

    async getUsers(path: string): Promise<Page<User>> {
        return this.getPage<User>(path, "users");
    }

    /** Deletes only the report: the event or comment stays published. */
    async dismissReport(uri: string): Promise<void> {
        await deleteHal(uri, this.authProvider);
    }

    /** Removes a reported event or comment. The server deletes its reports with it. */
    async removeContent(uri: string): Promise<void> {
        await deleteHal(uri, this.authProvider);
    }

    async suspendUser(username: string): Promise<void> {
        await sendUriList(`/users/${encodeURIComponent(username)}/suspension`, [], this.authProvider, "PUT");
    }

    async reactivateUser(username: string): Promise<void> {
        await deleteHal(`/users/${encodeURIComponent(username)}/suspension`, this.authProvider);
    }

    private async getPage<T>(path: string, key: string) {
        let resource = await getHal(path, this.authProvider);
        let items = mergeHalArray<T>(resource.embeddedArray(key) || []);
        const last = resource.link("last")?.href;
        // The page no longer exists, for example after removing its only item.
        if (items.length === 0 && last && last !== resource.link("self")?.href) {
            resource = await getHal(last, this.authProvider);
            items = mergeHalArray<T>(resource.embeddedArray(key) || []);
        }
        const { page } = resource as { page?: { number: number; totalPages: number } };
        return {
            items,
            number: (page?.number ?? 0) + 1,
            totalPages: Math.max(1, page?.totalPages ?? 1),
            self: resource.link("self")?.href ?? path,
            prev: resource.link("prev")?.href,
            next: resource.link("next")?.href,
        };
    }

    /** A report has both links; the one without a target answers 404. */
    private async getTarget(report: Report): Promise<ReportTarget | null> {
        const event = await this.getOptional<Event>(report.link("event").href);
        if (event) {
            return {
                kind: "event",
                uri: event.uri!,
                title: event.title,
                description: event.description,
                creator: await this.getUsername(event.link("creator").href),
            };
        }
        const comment = await this.getOptional<Comment>(report.link("comment").href);
        if (!comment) return null;
        const parent = await this.getOptional<Event>(comment.link("event").href);
        return {
            kind: "comment",
            uri: comment.uri!,
            content: comment.content,
            author: await this.getUsername(comment.link("author").href),
            eventTitle: parent?.title ?? null,
        };
    }

    private async getUsername(href: string): Promise<string | null> {
        return (await this.getOptional<User>(href))?.username ?? null;
    }

    private async getOptional<T>(href: string) {
        try {
            return mergeHal<T>(await getHal(href, this.authProvider));
        } catch (error) {
            if (isHalError(error, 404)) return null;
            throw error;
        }
    }
}
