import { deleteHal, getHal, mergeHal, mergeHalArray, patchHal, postHal, sendUriList } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";
import type { Event, EventPayload } from "@/types/event";
import type { Subcategory } from "@/types/subcategory";
import type { User } from "@/types/user";
import type { Comment, CommentPayload } from "@/types/comment";
import type { EventFormValues } from "@/types/eventForm";
import type { Report, ReportPayload } from "@/types/report";
import { localInputToIso } from "@/lib/dateUtils";

/** Converts the form strings into the JSON body the API expects (UTC instant). */
export function toEventPayload(values: EventFormValues): EventPayload {
    return {
        title: values.title.trim(),
        description: values.description.trim(),
        address: values.address.trim(),
        dateTime: localInputToIso(values.dateTime),
        maxParticipants: Number(values.maxParticipants),
        estimatedCost: Number(values.estimatedCost),
        subcategory: values.subcategory,
    };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Converts an API instant to a `datetime-local` value in the browser's time zone. */
export function isoToLocalInput(iso: string): string {
    const d = new Date(iso);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Form values for an existing event, so the edit form can be pre-filled. */
export function toFormValues(event: Event, subcategoryUri: string): EventFormValues {
    return {
        title: event.title,
        description: event.description,
        address: event.address,
        dateTime: isoToLocalInput(event.dateTime),
        maxParticipants: String(event.maxParticipants),
        estimatedCost: String(event.estimatedCost),
        subcategory: subcategoryUri,
    };
}

/** Only the fields that differ from `original`, for a partial PATCH. */
export function toEventPatch(values: EventFormValues, original: EventFormValues): Partial<EventPayload> {
    const next = toEventPayload(values);
    const patch: Partial<EventPayload> = {};
    if (values.title !== original.title) patch.title = next.title;
    if (values.description !== original.description) patch.description = next.description;
    if (values.address !== original.address) patch.address = next.address;
    if (values.dateTime !== original.dateTime) patch.dateTime = next.dateTime;
    if (values.maxParticipants !== original.maxParticipants) patch.maxParticipants = next.maxParticipants;
    if (values.estimatedCost !== original.estimatedCost) patch.estimatedCost = next.estimatedCost;
    if (values.subcategory !== original.subcategory) patch.subcategory = next.subcategory;
    return patch;
}

export class EventActionService {
    constructor(private authProvider: AuthProvider) {
    }

    async getSubcategories(): Promise<Subcategory[]> {
        const resource = await getHal("/subcategories?size=200", this.authProvider);
        return mergeHalArray<Subcategory>(resource.embeddedArray("subcategories") || []);
    }

    async createEvent(payload: EventPayload): Promise<Event> {
        const resource = await postHal("/events", payload, this.authProvider);
        return mergeHal<Event>(resource);
    }

    async getEventById(id: string): Promise<Event> {
        const resource = await getHal(`/events/${encodeURIComponent(id)}`, this.authProvider);
        return mergeHal<Event>(resource);
    }

    async getCommentsForEvent(eventUri: string): Promise<Comment[]> {
        const resource = await getHal(
            `/comments/search/findByEvent?event=${encodeURIComponent(eventUri)}`,
            this.authProvider,
        );
        return mergeHalArray<Comment>(resource.embeddedArray("comments") || []);
    }

    async getEventSubcategory(event: Event): Promise<Subcategory> {
        const resource = await getHal(event.link("subcategory").href, this.authProvider);
        return mergeHal<Subcategory>(resource);
    }

    /** URI of the event's subcategory, e.g. "/subcategories/1". */
    async getEventSubcategoryUri(event: Event): Promise<string> {
        return (await this.getEventSubcategory(event)).uri ?? "";
    }

    async updateEvent(id: string, patch: Partial<EventPayload>): Promise<Event> {
        const resource = await patchHal(`/events/${encodeURIComponent(id)}`, patch, this.authProvider);
        return mergeHal<Event>(resource);
    }

    /** Username of the event creator (the API requires login for this link). */
    async getCreatorUsername(event: Event): Promise<string> {
        const resource = await getHal(event.link("creator").href, this.authProvider);
        return mergeHal<User>(resource).username;
    }

    async deleteEvent(eventUri: string): Promise<void> {
        await deleteHal(eventUri, this.authProvider);
    }

    /** Participants of the event (the API requires login). */
    async getParticipants(eventUri: string): Promise<User[]> {
        const resource = await getHal(`${eventUri}/participants`, this.authProvider);
        return mergeHalArray<User>(resource.embeddedArray("users") || []);
    }

    /** Idempotent: joining twice keeps one registration. Rejects with 409 when the event is full. */
    async joinEvent(eventUri: string, userUri: string): Promise<void> {
        await sendUriList(`${eventUri}/participants`, [userUri], this.authProvider);
    }

    async leaveEvent(eventUri: string, username: string): Promise<void> {
        await deleteHal(`${eventUri}/participants/${encodeURIComponent(username)}`, this.authProvider);
    }

    /** The author is set by the server from the logged-in user. */
    async createComment(payload: CommentPayload): Promise<Comment> {
        const resource = await postHal("/comments", payload, this.authProvider);
        return mergeHal<Comment>(resource);
    }

    async getCommentAuthorUsername(comment: Comment): Promise<string> {
        const resource = await getHal(comment.link("author").href, this.authProvider);
        return mergeHal<User>(resource).username;
    }

    async updateComment(commentUri: string, content: string): Promise<Comment> {
        const resource = await patchHal(commentUri, { content }, this.authProvider);
        return mergeHal<Comment>(resource);
    }

    async deleteComment(commentUri: string): Promise<void> {
        await deleteHal(commentUri, this.authProvider);
    }

    async createReport(payload: ReportPayload): Promise<Report> {
        const resource = await postHal("/reports", payload, this.authProvider);
        return mergeHal<Report>(resource);
    }
}
