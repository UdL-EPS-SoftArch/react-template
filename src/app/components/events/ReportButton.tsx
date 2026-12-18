"use client";

import { useId, useState } from "react";
import Link from "next/link";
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
        return (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <Link href="/login" className="text-blue-600 underline">Log in</Link>
                {" or "}
                <Link href="/users/register" className="text-blue-600 underline">register</Link>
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
            <p role="status" aria-live="polite" className="text-sm text-green-700 dark:text-green-400">
                Your {targetKind} report has been submitted.
            </p>
        );
    }

    return (
        <div className="grid gap-2">
            {!confirming ? (
                <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 w-fit"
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
                    className="grid gap-3 rounded-md border border-amber-300 p-4 dark:border-amber-800"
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
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
    );
}
