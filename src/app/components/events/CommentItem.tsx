"use client";

import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EventActionService } from "@/api/eventActionApi";
import { HalError, isHalError } from "@/api/halClient";
import { useAuth } from "@/app/components/authentication";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Comment } from "@/types/comment";
import ReportButton from "@/app/components/events/ReportButton";
import { Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const iconAction = "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-lime";

type Props = {
    comment: Comment;
    onUpdated: (comment: Comment) => void;
    onDeleted: (commentUri: string) => void;
};

type FormValues = { content: string };
type AuthorCheck = {
    commentUri: string;
    username: string;
    status: "resolved" | "error";
    isAuthor: boolean;
    author?: string;
};

function actionErrorMessage(error: unknown, action: "edit" | "delete"): string {
    if (isHalError(error, 401)) return `Log in to ${action} this comment.`;
    if (isHalError(error, 403)) return `You are not allowed to ${action} this comment.`;
    if (isHalError(error, 404)) return "This comment no longer exists.";
    if (isHalError(error, 400)) return "A comment cannot be empty.";
    if (error instanceof HalError) return `Could not ${action} this comment (HTTP ${error.status}).`;
    return `Could not ${action} this comment. Please try again.`;
}

export default function CommentItem({ comment, onUpdated, onDeleted }: Props) {
    const { user } = useAuth();
    const dialogId = useId();
    const editorId = useId();
    const [authorCheck, setAuthorCheck] = useState<AuthorCheck | null>(null);
    const [editing, setEditing] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: { content: comment.content } });

    useEffect(() => {
        let current = true;
        if (!user || !comment.uri) {
            return;
        }

        const commentUri = comment.uri;
        const username = user.username;
        new EventActionService(clientAuthProvider()).getCommentAuthorUsername(comment)
            .then(authorUsername => {
                if (current) {
                    setAuthorCheck({
                        commentUri,
                        username,
                        status: "resolved",
                        isAuthor: authorUsername === username,
                        author: authorUsername,
                    });
                }
            })
            .catch(() => {
                if (current) {
                    setAuthorCheck({ commentUri, username, status: "error", isAuthor: false });
                }
            });

        return () => {
            current = false;
        };
    }, [comment, user]);

    const currentAuthorCheck = authorCheck
        && authorCheck.commentUri === comment.uri
        && authorCheck.username === user?.username
        ? authorCheck
        : null;
    const isAuthor = currentAuthorCheck?.status === "resolved" && currentAuthorCheck.isAuthor;
    const checkingAuthor = !!user && !!comment.uri && !currentAuthorCheck;
    const authorError = currentAuthorCheck?.status === "error";
    // Authors are only readable when logged in.
    const author = currentAuthorCheck?.author ?? "Someone";

    async function saveComment({ content }: FormValues) {
        if (!comment.uri) {
            setError("This comment cannot be edited because its resource link is missing.");
            return;
        }
        setError(null);
        try {
            const updated = await new EventActionService(clientAuthProvider())
                .updateComment(comment.uri, content.trim());
            reset({ content: updated.content });
            setEditing(false);
            onUpdated(updated);
        } catch (saveError) {
            setError(actionErrorMessage(saveError, "edit"));
        }
    }

    async function deleteComment() {
        if (!comment.uri) {
            setError("This comment cannot be deleted because its resource link is missing.");
            setConfirmingDelete(false);
            return;
        }
        setDeleting(true);
        setError(null);
        try {
            await new EventActionService(clientAuthProvider()).deleteComment(comment.uri);
            onDeleted(comment.uri);
        } catch (deleteError) {
            setError(actionErrorMessage(deleteError, "delete"));
            setConfirmingDelete(false);
            setDeleting(false);
        }
    }

    function startEditing() {
        setError(null);
        reset({ content: comment.content });
        setEditing(true);
    }

    return (
        <article className={cn("flex items-start gap-2.5", isAuthor && "flex-row-reverse")}>
            <span aria-hidden="true"
                  className={cn("mt-5 grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold uppercase",
                      isAuthor ? "bg-lime text-paper" : "bg-violet")}>
                {author.charAt(0)}
            </span>

            <div className={cn("grid min-w-0 max-w-[85%] gap-1", isAuthor ? "justify-items-end" : "justify-items-start",
                (editing || confirmingDelete) && "w-full")}>
                <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    <span className="font-bold text-ink wrap-anywhere">{isAuthor ? "You" : author}</span>
                    {comment.created && (
                        <time dateTime={comment.created}>
                            {new Intl.DateTimeFormat("en-GB", {
                                dateStyle: "medium",
                                timeStyle: "short",
                                timeZone: "Europe/Madrid",
                            }).format(new Date(comment.created))}
                        </time>
                    )}
                </p>

                {editing ? (
                    <form onSubmit={handleSubmit(saveComment)} className="grid w-full gap-2" noValidate>
                        <Label htmlFor={editorId} className="sr-only">Edit your comment</Label>
                        <Textarea
                            id={editorId}
                            rows={2}
                            className="min-h-16"
                            aria-describedby={errors.content ? `${editorId}-error` : undefined}
                            {...register("content", {
                                validate: value => !!value.trim() || "Comment cannot be empty.",
                            })}
                        />
                        {errors.content && (
                            <p id={`${editorId}-error`} role="alert" className="text-sm font-semibold text-destructive">
                                {errors.content.message}
                            </p>
                        )}
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Saving…" : "Save comment"}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isSubmitting}
                                onClick={() => {
                                    setEditing(false);
                                    setError(null);
                                }}
                            >
                                Cancel edit
                            </Button>
                        </div>
                    </form>
                ) : (
                    <p className={cn("w-fit max-w-full rounded-2xl px-4 py-2.5 whitespace-pre-wrap wrap-anywhere",
                        isAuthor ? "rounded-tr-sm bg-violet" : "rounded-tl-sm bg-muted")}>
                        {comment.content}
                    </p>
                )}

                <div className={cn("flex flex-wrap items-center gap-1", isAuthor && "justify-end")}>
                    {isAuthor && comment.uri && !editing && (
                        <>
                            <button type="button" className={iconAction} aria-label="Edit comment" title="Edit" onClick={startEditing}>
                                <Pencil aria-hidden="true" className="size-4" />
                            </button>
                            <button
                                type="button"
                                className={cn(iconAction, "hover:text-destructive")}
                                aria-label="Delete comment"
                                title="Delete"
                                onClick={() => {
                                    setError(null);
                                    setConfirmingDelete(true);
                                }}
                            >
                                <Trash2 aria-hidden="true" className="size-4" />
                            </button>
                        </>
                    )}
                    {comment.uri && <ReportButton targetKind="comment" targetUri={comment.uri} />}
                    {user && checkingAuthor && (
                        <p role="status" className="sr-only">Checking comment permissions…</p>
                    )}
                </div>

                {user && authorError && (
                    <p role="alert" className="text-sm font-semibold text-destructive">
                        Could not verify comment ownership; editing and deleting are unavailable.
                    </p>
                )}
                {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}

                {confirmingDelete && (
                    <div
                        role="alertdialog"
                        aria-labelledby={`${dialogId}-title`}
                        className="grid w-full gap-3 rounded-2xl border border-destructive bg-paper p-3"
                    >
                        <p id={`${dialogId}-title`} className="text-sm">
                            Delete this comment? This cannot be undone.
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button type="button" variant="destructive" disabled={deleting} onClick={deleteComment}>
                                {deleting ? "Deleting…" : "Confirm delete"}
                            </Button>
                            <Button type="button" variant="outline" disabled={deleting}
                                    onClick={() => setConfirmingDelete(false)}>
                                Cancel
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </article>
    );
}
