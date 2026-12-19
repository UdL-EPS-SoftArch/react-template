"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/app/components/authentication";
import { EventActionService } from "@/api/eventActionApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Comment } from "@/types/comment";

type Props = {
    /** URI of the event, e.g. "/events/1". */
    eventUri: string;
    /** Called with the created comment so the parent can show it without reloading. */
    onPosted?: (comment: Comment) => void;
};

type FormValues = { content: string };

function messageFor(error: unknown): string {
    if (isHalError(error, 401) || isHalError(error, 403)) return "You must be logged in to comment.";
    if (isHalError(error, 400)) return "The comment cannot be empty.";
    if (isHalError(error, 404)) return "This event no longer exists.";
    return "Could not post the comment. Please try again.";
}

export default function CommentForm({ eventUri, onPosted }: Props) {
    const { user } = useAuth();
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [error, setError] = useState<string | null>(null);

    if (!user) {
        return (
            <p className="text-sm text-muted-foreground">
                <Link href="/login" className="text-link">Log in</Link> to write a comment.
            </p>
        );
    }

    async function submit({ content }: FormValues) {
        setError(null);
        try {
            const comment = await new EventActionService(clientAuthProvider())
                .createComment({ content: content.trim(), event: eventUri });
            reset();
            onPosted?.(comment);
        } catch (e) {
            setError(messageFor(e));
        }
    }

    // Enter sends, Shift+Enter adds a line. Ignored while an input method is composing.
    function sendOnEnter(event: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        if (event.nativeEvent.isComposing || event.repeat || isSubmitting) return;
        event.currentTarget.form?.requestSubmit();
    }

    return (
        <form onSubmit={handleSubmit(submit)} className="grid gap-2" noValidate>
            <Label htmlFor="comment-content" className="sr-only">Add a comment</Label>
            <div className="flex flex-wrap items-end gap-2">
                <Textarea id="comment-content" rows={1} aria-describedby="comment-error"
                          placeholder="Say something to the group…" onKeyDown={sendOnEnter}
                          className="min-h-11 max-h-32 flex-1 basis-48 resize-none rounded-3xl"
                          {...register("content", { validate: v => !!v.trim() || "Write something before posting" })} />
                <Button type="submit" disabled={isSubmitting}>
                    <SendHorizontal aria-hidden="true" />
                    {isSubmitting ? "Posting…" : "Post comment"}
                </Button>
            </div>
            {errors.content && <p id="comment-error" role="alert" className="text-sm font-semibold text-destructive">{errors.content.message}</p>}
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
        </form>
    );
}
