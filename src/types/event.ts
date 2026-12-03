import { Resource } from "halfred";

// Importing `Event` shadows the DOM type of the same name, as intended.
export interface EventEntity {
    uri?: string;
    title: string;
    description: string;
    address: string;
    /** ISO-8601 instant with `Z` or offset, e.g. "2026-12-31T19:00:00Z". */
    dateTime: string;
    maxParticipants: number;
    estimatedCost: number;
    /** Server-set ISO instant. */
    readonly created?: string;
    /** Server-set ISO instant. */
    readonly modified?: string;
}

export type Event = EventEntity & Resource;

/** Body to create an event. Relations are sent as URIs and read back through `_links`. */
export type EventPayload =
    Pick<EventEntity, "title" | "description" | "address" | "dateTime" | "maxParticipants" | "estimatedCost">
    & { subcategory: string };
