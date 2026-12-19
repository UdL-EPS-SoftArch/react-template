"use client";

import { ErrorNote } from "@/app/components/ui-kit/states";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { adminErrorMessage } from "@/app/components/admin/adminErrors";

type Props = {
    label: string;
    question: string;
    confirmLabel: string;
    destructive?: boolean;
    /** Set while another action on the same item is running. */
    disabled?: boolean;
    onConfirm: () => Promise<void>;
};

/** A button that runs its action only after a second, explicit confirmation. */
export default function ConfirmAction({ label, question, confirmLabel, destructive, disabled, onConfirm }: Props) {
    const questionId = useId();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // State updates too late to stop a second click in the same frame.
    const running = useRef(false);
    const variant = destructive ? "destructive" : "default";

    async function confirm() {
        if (running.current) return;
        running.current = true;
        setBusy(true);
        setError(null);
        try {
            await onConfirm();
            setConfirming(false);
        } catch (e) {
            setError(adminErrorMessage(e));
        } finally {
            running.current = false;
            setBusy(false);
        }
    }

    return (
        <div className="grid justify-items-start gap-2">
            {!confirming ? (
                <Button type="button" variant={variant} className="min-h-11" disabled={disabled}
                        onClick={() => setConfirming(true)}>
                    {label}
                </Button>
            ) : (
                <div role="alertdialog" aria-labelledby={questionId}
                     className="grid gap-3 wrap-anywhere rounded-lg border-2 border-line bg-sun p-3 sm:p-4">
                    <p id={questionId} className="text-sm font-medium">{question}</p>
                    <div className="flex flex-wrap gap-2">
                        <Button type="button" variant={variant} className="min-h-11" disabled={busy || disabled}
                                onClick={confirm}>
                            {busy ? "Working…" : confirmLabel}
                        </Button>
                        <Button type="button" variant="outline" className="min-h-11" disabled={busy}
                                onClick={() => {
                                    setConfirming(false);
                                    setError(null);
                                }}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}
            {error && <ErrorNote>{error}</ErrorNote>}
        </div>
    );
}
