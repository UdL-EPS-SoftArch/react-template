import { Resource } from "halfred";

export interface ReportEntity {
    uri?: string;
    /** Server-set ISO instant. */
    readonly created?: string;
}

export type Report = ReportEntity & Resource;

/** Body to create a report: exactly one target URI. The reporter is set by the server. */
export type ReportPayload =
    | { event: string; comment?: never }
    | { comment: string; event?: never };
