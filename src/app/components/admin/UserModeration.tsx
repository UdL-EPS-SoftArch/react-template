"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AdminService } from "@/api/adminApi";
import { adminErrorMessage } from "@/app/components/admin/adminErrors";
import ConfirmAction from "@/app/components/admin/ConfirmAction";
import { clientAuthProvider } from "@/lib/authProvider";
import type { User } from "@/types/user";

export default function UserModeration({ currentUsername }: { currentUsername: string }) {
    const [users, setUsers] = useState<User[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(() => new AdminService(clientAuthProvider()).getUsers()
        .then(items => {
            setUsers(items);
            setError(null);
        })
        .catch(e => setError(adminErrorMessage(e))), []);

    useEffect(() => {
        load();
    }, [load]);

    async function setSuspended(username: string, suspended: boolean) {
        const service = new AdminService(clientAuthProvider());
        await (suspended ? service.suspendUser(username) : service.reactivateUser(username));
        await load();
    }

    // Admins are left out, so nobody can lock themselves or another admin out.
    const others = users?.filter(u => !u.admin && u.username !== currentUsername);

    return (
        <section aria-labelledby="user-moderation" className="grid gap-4">
            <h2 id="user-moderation" className="text-lg font-semibold">Users</h2>
            {error ? (
                <div className="grid justify-items-start gap-2">
                    <p role="alert" className="text-sm text-red-600">{error}</p>
                    <Button type="button" variant="outline" className="min-h-11" onClick={() => {
                        setError(null);
                        load();
                    }}>Try again</Button>
                </div>
            ) : !others ? (
                <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Loading users…</p>
            ) : others.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">There are no users to moderate.</p>
            ) : (
                <ul className="grid gap-3">
                    {others.map(u => (
                        <li key={u.username} aria-label={`User ${u.username}`}
                            className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                            <div>
                                <p className="break-all font-medium">{u.username}</p>
                                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                    {u.suspended ? "Suspended" : "Active"}
                                </p>
                            </div>
                            <ConfirmAction
                                key={String(u.suspended)}
                                destructive={!u.suspended}
                                label={u.suspended ? "Reactivate" : "Suspend"}
                                confirmLabel={u.suspended ? "Yes, reactivate" : "Yes, suspend"}
                                question={u.suspended
                                    ? `Reactivate ${u.username}? They will be able to log in again.`
                                    : `Suspend ${u.username}? They will not be able to log in.`}
                                onConfirm={() => setSuspended(u.username, !u.suspended)}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
