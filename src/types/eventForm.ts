/** Raw values of the event form (all strings, as typed by the user). */
export type EventFormValues = {
    title: string;
    description: string;
    address: string;
    /** `datetime-local` value, e.g. "2030-11-10T16:00". Interpreted in the browser's timezone. */
    dateTime: string;
    maxParticipants: string;
    estimatedCost: string;
    /** Subcategory URI, e.g. "/subcategories/1". */
    subcategory: string;
};
