import { Resource } from "halfred";

// Importing `Comment` shadows the DOM type of the same name, as intended.
export interface CommentEntity {
    uri?: string;
    content: string;
    /** Server-set ISO instant. */
    readonly created?: string;
}

export type Comment = CommentEntity & Resource;

/** Body to create a comment. `event` is a URI; the author is set by the server. */
export type CommentPayload = Pick<CommentEntity, "content"> & { event: string };
