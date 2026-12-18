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
    target: ReportTarget;
};

export class AdminService {
    constructor(private authProvider: AuthProvider) {
    }

    /** Every report with its reporter and target. Reports whose target is already gone are left out. */
    async getReports(): Promise<ReportedItem[]> {
        const reports = await this.getAll<Report>("/reports?size=100", "reports");
        const items = await Promise.all(reports.map(async report => {
            const target = await this.getTarget(report);
            if (!target) return null;
            return {
                uri: report.uri!,
                created: report.created ?? null,
                reporter: await this.getUsername(report.link("reporter").href),
                target,
            };
        }));
        return items.filter(item => item !== null);
    }

    async getUsers(): Promise<User[]> {
        return this.getAll<User>("/users?size=100", "users");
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

    private async getAll<T>(path: string, key: string) {
        const items = [];
        let next: string | undefined = path;
        while (next) {
            const page = await getHal(next, this.authProvider);
            items.push(...mergeHalArray<T>(page.embeddedArray(key) || []));
            next = page.link("next")?.href;
        }
        return items;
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
