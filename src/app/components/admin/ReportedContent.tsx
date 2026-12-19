"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminService, REPORTS_PATH, type ReportedItem, type ReportTarget } from "@/api/adminApi";
import { isHalError } from "@/api/halClient";
import ConfirmAction from "@/app/components/admin/ConfirmAction";
import Pagination from "@/app/components/admin/Pagination";
import StatusBadge from "@/app/components/admin/StatusBadge";
import { usePagedList } from "@/app/components/admin/usePagedList";
import { clientAuthProvider } from "@/lib/authProvider";

const formatDate = (iso: string) => new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
}).format(new Date(iso));

const fetchReports = (path: string) => new AdminService(clientAuthProvider()).getReports(path);

export default function ReportedContent() {
    const { page, error, loading, open, reload } = usePagedList(fetchReports, REPORTS_PATH);
    const [message, setMessage] = useState("");

    async function moderate(action: (service: AdminService) => Promise<void>, done: string) {
        setMessage("");
        let result = done;
        try {
            await action(new AdminService(clientAuthProvider()));
        } catch (e) {
            // Someone else handled it first: the list only needs refreshing.
            if (!isHalError(e, 404)) throw e;
            result = "This report had already been handled.";
        }
        setMessage(result);
        await reload();
    }

    const remove = (target: ReportTarget) => moderate(
        service => service.removeContent(target.uri),
        `The ${target.kind} and its reports have been removed.`);

    const dismiss = ({ uri, target }: ReportedItem) => moderate(
        service => service.dismissReport(uri),
        target ? `Report dismissed. The ${target.kind} is still published.` : "Report dismissed.");

    return (
        <section aria-labelledby="reported-content" className="grid gap-4">
            <h2 id="reported-content" className="text-lg font-semibold">Reported content</h2>
            <p role="status" className="text-sm text-green-700 empty:sr-only dark:text-green-400">{message}</p>
            {error ? (
                <div className="grid justify-items-start gap-2">
                    <p role="alert" className="text-sm text-red-600">{error}</p>
                    <Button type="button" variant="outline" className="min-h-11" disabled={loading}
                            onClick={reload}>Try again</Button>
                </div>
            ) : !page ? (
                <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Loading reports…</p>
            ) : page.items.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">There are no reports to review.</p>
            ) : (
                <>
                    <ul aria-busy={loading} className="grid gap-3 aria-busy:opacity-60">
                        {page.items.map(report => (
                            <ReportItem key={report.uri} report={report} onRemove={remove} onDismiss={dismiss} />
                        ))}
                    </ul>
                    <Pagination label="Report pages" page={page} disabled={loading} onOpen={path => {
                        setMessage("");
                        open(path);
                    }} />
                </>
            )}
        </section>
    );
}

type ItemProps = {
    report: ReportedItem;
    onRemove: (target: ReportTarget) => Promise<void>;
    onDismiss: (report: ReportedItem) => Promise<void>;
};

function ReportItem({ report, onRemove, onDismiss }: ItemProps) {
    const { target } = report;
    const [busy, setBusy] = useState(false);
    const kind = target?.kind ?? "content";
    const name = !target ? "No longer available" : target.kind === "event" ? target.title : target.content;

    async function run(action: () => Promise<void>) {
        setBusy(true);
        try {
            await action();
        } finally {
            setBusy(false);
        }
    }

    return (
        <li aria-label={`Reported ${kind}: ${name}`}
            className="grid gap-2 wrap-anywhere rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase text-zinc-500">Reported {kind}</p>
                <StatusBadge tone="warning">Pending review</StatusBadge>
            </div>
            <p className="max-h-60 overflow-y-auto whitespace-pre-wrap font-medium">{name}</p>
            {target?.kind === "event" && <p className="text-sm">{target.description}</p>}
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {target?.kind === "event" && `Created by ${target.creator ?? "unknown"} · `}
                {target?.kind === "comment" &&
                    `Written by ${target.author ?? "unknown"} on “${target.eventTitle ?? "unknown event"}” · `}
                {`Reported by ${report.reporter ?? "unknown"}`}
                {report.created && ` on ${formatDate(report.created)}`}
            </p>
            <div className="flex flex-wrap items-start gap-3">
                <ConfirmAction label="Dismiss report" confirmLabel="Yes, dismiss" disabled={busy}
                               question={target
                                   ? `Dismiss this report? The ${kind} will stay published.`
                                   : "Dismiss this report?"}
                               onConfirm={() => run(() => onDismiss(report))} />
                {target && (
                    <ConfirmAction destructive label={`Remove ${kind}`} confirmLabel="Yes, remove" disabled={busy}
                                   question={target.kind === "event"
                                       ? "Remove this event and its comments? This cannot be undone."
                                       : "Remove this comment? This cannot be undone."}
                                   onConfirm={() => run(() => onRemove(target))} />
                )}
            </div>
        </li>
    );
}
