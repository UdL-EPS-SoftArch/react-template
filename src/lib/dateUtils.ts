const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(:\d{2}(\.\d{1,3})?)?$/;

/**
 * Converts a `datetime-local` input value, read in the user's time zone, to an ISO UTC string with `Z`.
 * Call it in the browser: on the server it would use the server's time zone.
 *
 * @throws RangeError if the value is not a complete, existing date and time.
 */
export function localInputToIso(value: string): string {
    const match = LOCAL_DATE_TIME.exec(value);
    const date = new Date(value);
    // The day comparison rejects dates such as 30 February, which Date would roll over to March
    if (!match || Number.isNaN(date.getTime()) || date.getDate() !== Number(match[3])) {
        throw new RangeError(`Invalid local date/time: "${value}"`);
    }
    return date.toISOString();
}

/**
 * Formats an ISO instant from the API as a readable date and time in the local time zone.
 * Returns an empty string if the value is missing or invalid.
 * Use it in client components, so that the zone is the user's.
 */
export function formatInstant(iso: string | null | undefined, locale?: string): string {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
}
