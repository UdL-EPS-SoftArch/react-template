"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminService, usersPath, type UserFilter } from "@/api/adminApi";
import ConfirmAction from "@/app/components/admin/ConfirmAction";
import Pagination from "@/app/components/admin/Pagination";
import StatusBadge from "@/app/components/admin/StatusBadge";
import { usePagedList } from "@/app/components/admin/usePagedList";
import { clientAuthProvider } from "@/lib/authProvider";
import type { User } from "@/types/user";

const NO_FILTER: UserFilter = { text: "", status: "all" };
const FIRST_PATH = usersPath(NO_FILTER);

const fetchUsers = (path: string) => new AdminService(clientAuthProvider()).getUsers(path);

export default function UserModeration() {
    const { page, error, loading, open, reload } = usePagedList(fetchUsers, FIRST_PATH);
    const [filter, setFilter] = useState(NO_FILTER);
    const [filtered, setFiltered] = useState(false);
    const [message, setMessage] = useState("");

    function show(path: string) {
        setMessage("");
        open(path);
    }

    function search(next: UserFilter) {
        setFilter(next);
        setFiltered(next.text !== "" || next.status !== "all");
        show(usersPath(next));
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        search({ ...filter, text: filter.text.trim() });
    }

    async function setSuspended(username: string, suspended: boolean) {
        setMessage("");
        const service = new AdminService(clientAuthProvider());
        await (suspended ? service.suspendUser(username) : service.reactivateUser(username));
        setMessage(`${username} has been ${suspended ? "suspended" : "reactivated"}.`);
        await reload();
    }

    return (
        <section aria-labelledby="user-moderation" className="grid gap-4">
            <h2 id="user-moderation" className="text-lg font-semibold">Users</h2>
            <form role="search" aria-label="Search users" onSubmit={submit}
                  className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
                <div className="grid gap-2">
                    <Label htmlFor="user-search">Username</Label>
                    <Input id="user-search" type="search" autoComplete="off" className="h-11" value={filter.text}
                           onChange={e => setFilter({ ...filter, text: e.target.value })} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="user-status">Status</Label>
                    <select id="user-status" value={filter.status}
                            onChange={e => setFilter({ ...filter, status: e.target.value as UserFilter["status"] })}
                            className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">
                        <option value="all">All</option>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                    </select>
                </div>
                <div className="flex gap-2">
                    <Button type="submit" className="h-11">Search</Button>
                    {filtered && (
                        <Button type="button" variant="outline" className="h-11"
                                onClick={() => search(NO_FILTER)}>Clear</Button>
                    )}
                </div>
            </form>
            <p role="status" className="wrap-anywhere text-sm text-green-700 empty:sr-only dark:text-green-400">
                {message}
            </p>
            {error ? (
                <div className="grid justify-items-start gap-2">
                    <p role="alert" className="text-sm text-red-600">{error}</p>
                    <Button type="button" variant="outline" className="min-h-11" disabled={loading}
                            onClick={reload}>Try again</Button>
                </div>
            ) : !page ? (
                <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Loading users…</p>
            ) : page.items.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    {filtered ? "No users match your search." : "There are no users to moderate."}
                </p>
            ) : (
                <>
                    <ul aria-busy={loading} className="grid gap-3 aria-busy:opacity-60">
                        {page.items.map(user => (
                            <UserItem key={user.username} user={user} onSetSuspended={setSuspended} />
                        ))}
                    </ul>
                    <Pagination label="User pages" page={page} disabled={loading} onOpen={show} />
                </>
            )}
        </section>
    );
}

type ItemProps = { user: User; onSetSuspended: (username: string, suspended: boolean) => Promise<void> };

function UserItem({ user, onSetSuspended }: ItemProps) {
    const { username, admin, suspended } = user;
    return (
        <li aria-label={`User ${username}`}
            className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="grid gap-1">
                <p className="break-all font-medium">{username}</p>
                <div className="flex flex-wrap gap-2">
                    {admin && <StatusBadge tone="neutral">Administrator</StatusBadge>}
                    <StatusBadge tone={suspended ? "bad" : "good"}>{suspended ? "Suspended" : "Active"}</StatusBadge>
                </div>
            </div>
            {/* Admins have no action, so nobody can lock themselves or another admin out. */}
            {!admin && (
                <ConfirmAction
                    key={String(suspended)}
                    destructive={!suspended}
                    label={suspended ? "Reactivate" : "Suspend"}
                    confirmLabel={suspended ? "Yes, reactivate" : "Yes, suspend"}
                    question={suspended
                        ? `Reactivate ${username}? They will be able to log in again.`
                        : `Suspend ${username}? They will not be able to log in.`}
                    onConfirm={() => onSetSuspended(username, !suspended)}
                />
            )}
        </li>
    );
}
