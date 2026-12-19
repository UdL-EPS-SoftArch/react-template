"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EventActionService } from "@/api/eventActionApi";
import { HalError, isHalError } from "@/api/halClient";
import { useAuth } from "@/app/components/authentication";
import { clientAuthProvider } from "@/lib/authProvider";
import type { ReportPayload } from "@/types/report";

type Props = {
    targetKind: "event" | "comment";
    targetUri: string;
};

function reportErrorMessage(error: unknown, targetKind: Props["targetKind"]): string {
    if (isHalError(error, 409)) return `You have already reported this ${targetKind}.`;
    if (isHalError(error, 401) || isHalError(error, 403)) {
        return `Please log in to report this ${targetKind}.`;
    }
    if (isHalError(error, 400)) return `This ${targetKind} could not be reported.`;
    if (error instanceof HalError) return `Could not report this ${targetKind} (HTTP ${error.status}).`;
    return `Could not report this ${targetKind}. Please try again.`;
}

export default function ReportButton({ targetKind, targetUri }: Props) {
    const { user } = useAuth();
    const dialogId = useId();
    const [confirming, setConfirming] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!user) {
        // In the chat, a login prompt under every message would drown the conversation.
        if (targetKind === "comment") return null;
        return (
            <p className="text-sm text-muted-foreground">
                <Link href="/login" className="text-link">Log in</Link>
                {" or "}
                <Link href="/users/register" className="text-link">register</Link>
                {` to report this ${targetKind}.`}
            </p>
        );
    }

    async function submitReport() {
        const payload: ReportPayload = targetKind === "event"
            ? { event: targetUri }
            : { comment: targetUri };
        setSubmitting(true);
        setError(null);
        try {
            await new EventActionService(clientAuthProvider()).createReport(payload);
            setSubmitted(true);
            setConfirming(false);
        } catch (reportError) {
            setError(reportErrorMessage(reportError, targetKind));
            setConfirming(false);
        } finally {
            setSubmitting(false);
        }
    }

    if (submitted) {
        return (
            <p role="status" aria-live="polite" className="text-sm font-bold text-success">
                Your {targetKind} report has been submitted.
            </p>
        );
    }

    return (
        <div className="grid gap-2">
            {!confirming && targetKind === "comment" ? (
                <button type="button" aria-label="Report comment" title="Report"
                        className="grid size-9 place-items-center rounded-full text-muted-foreground/70 transition-colors hover:bg-muted hover:text-destructive"
                        onClick={() => {
                            setError(null);
                            setConfirming(true);
                        }}>
                    <Flag aria-hidden="true" className="size-3.5" />
                </button>
            ) : !confirming ? (
                <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={() => {
                        setError(null);
                        setConfirming(true);
                    }}
                >
                    Report {targetKind}
                </Button>
            ) : (
                <div
                    role="alertdialog"
                    aria-labelledby={`${dialogId}-title`}
                    className="grid gap-3 rounded-2xl border border-input bg-sun p-3"
                >
                    <p id={`${dialogId}-title`} className="text-sm">
                        Submit a report for this {targetKind}?
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            className="min-h-11"
                            disabled={submitting}
                            onClick={submitReport}
                        >
                            {submitting ? "Submitting…" : "Confirm report"}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            disabled={submitting}
                            onClick={() => setConfirming(false)}
                        >
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
        </div>
    );
}
