"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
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

    return (
        <form onSubmit={handleSubmit(submit)} className="grid gap-2" noValidate>
            <Label htmlFor="comment-content">Add a comment</Label>
            <Textarea id="comment-content" rows={3} aria-describedby="comment-error"
                      {...register("content", { validate: v => !!v.trim() || "Write something before posting" })} />
            {errors.content && <p id="comment-error" role="alert" className="text-sm font-semibold text-destructive">{errors.content.message}</p>}
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
            <Button type="submit" className="w-fit" disabled={isSubmitting}>
                {isSubmitting ? "Posting…" : "Post comment"}
            </Button>
        </form>
    );
}
