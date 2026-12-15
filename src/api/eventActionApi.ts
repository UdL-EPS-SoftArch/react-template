import { getHal, mergeHal, mergeHalArray, postHal } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";
import type { Event, EventPayload } from "@/types/event";
import type { Subcategory } from "@/types/subcategory";
import type { EventFormValues } from "@/types/eventForm";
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
}
