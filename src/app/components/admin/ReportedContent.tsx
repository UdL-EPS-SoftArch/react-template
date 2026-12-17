"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminService, type ReportedItem } from "@/api/adminApi";
import { isHalError } from "@/api/halClient";
import { adminErrorMessage } from "@/app/components/admin/adminErrors";
import ConfirmAction from "@/app/components/admin/ConfirmAction";
import { clientAuthProvider } from "@/lib/authProvider";

const formatDate = (iso: string) => new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
}).format(new Date(iso));

export default function ReportedContent() {
    const [reports, setReports] = useState<ReportedItem[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(() => new AdminService(clientAuthProvider()).getReports()
        .then(items => {
            setReports(items);
            setError(null);
        })
        .catch(e => setError(adminErrorMessage(e))), []);

    useEffect(() => {
        load();
    }, [load]);

    async function remove(uri: string) {
        try {
            await new AdminService(clientAuthProvider()).removeContent(uri);
        } catch (e) {
            // Someone else removed it first: the list only needs refreshing.
            if (!isHalError(e, 404)) throw e;
        }
        await load();
    }

    return (
        <section aria-labelledby="reported-content" className="grid gap-4">
            <h2 id="reported-content" className="text-lg font-semibold">Reported content</h2>
            {error ? (
                <div className="grid justify-items-start gap-2">
                    <p role="alert" className="text-sm text-red-600">{error}</p>
                    <Button type="button" variant="outline" className="min-h-11" onClick={() => {
                        setError(null);
                        load();
                    }}>Try again</Button>
                </div>
            ) : !reports ? (
                <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Loading reports…</p>
            ) : reports.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">There are no reports to review.</p>
            ) : (
                <ul className="grid gap-3">
                    {reports.map(report => <ReportItem key={report.uri} report={report} onRemove={remove} />)}
                </ul>
            )}
        </section>
    );
}

type ItemProps = { report: ReportedItem; onRemove: (uri: string) => Promise<void> };

function ReportItem({ report, onRemove }: ItemProps) {
    const { target } = report;
    const name = target.kind === "event" ? target.title : target.content;
    return (
        <li aria-label={`Reported ${target.kind}: ${name}`}
            className="grid gap-2 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <p className="text-xs font-medium uppercase text-zinc-500">Reported {target.kind}</p>
            <p className="whitespace-pre-wrap break-words font-medium">{name}</p>
            {target.kind === "event" && <p className="break-words text-sm">{target.description}</p>}
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {target.kind === "event"
                    ? `Created by ${target.creator ?? "unknown"}`
                    : `Written by ${target.author ?? "unknown"} on “${target.eventTitle ?? "unknown event"}”`}
                {` · Reported by ${report.reporter ?? "unknown"}`}
                {report.created && ` on ${formatDate(report.created)}`}
            </p>
            <ConfirmAction destructive label={`Remove ${target.kind}`} confirmLabel="Yes, remove"
                           question={target.kind === "event"
                               ? "Remove this event and its comments? This cannot be undone."
                               : "Remove this comment? This cannot be undone."}
                           onConfirm={() => onRemove(target.uri)} />
        </li>
    );
}
