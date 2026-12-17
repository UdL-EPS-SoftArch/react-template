"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { adminErrorMessage } from "@/app/components/admin/adminErrors";

type Props = {
    label: string;
    question: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
};

/** A button that runs its action only after a second, explicit confirmation. */
export default function ConfirmAction({ label, question, confirmLabel, destructive, onConfirm }: Props) {
    const questionId = useId();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const variant = destructive ? "destructive" : "default";

    async function confirm() {
        setBusy(true);
        setError(null);
        try {
            await onConfirm();
            setConfirming(false);
        } catch (e) {
            setError(adminErrorMessage(e));
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="grid justify-items-start gap-2">
            {!confirming ? (
                <Button type="button" variant={variant} className="min-h-11" onClick={() => setConfirming(true)}>
                    {label}
                </Button>
            ) : (
                <div role="alertdialog" aria-labelledby={questionId}
                     className="grid gap-3 rounded-md border border-zinc-300 p-4 dark:border-zinc-700">
                    <p id={questionId} className="text-sm font-medium">{question}</p>
                    <div className="flex gap-2">
                        <Button type="button" variant={variant} className="min-h-11" disabled={busy}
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
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
    );
}
