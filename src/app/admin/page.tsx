"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isHalError } from "@/api/halClient";
import { UsersService } from "@/api/userApi";
import { useAuth } from "@/app/components/authentication";
import ReportedContent from "@/app/components/admin/ReportedContent";
import UserModeration from "@/app/components/admin/UserModeration";
import { clientAuthProvider } from "@/lib/authProvider";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";
import { ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";

type Access =
    | { state: "loading" }
    | { state: "loggedOut" }
    | { state: "forbidden" }
    | { state: "failed" }
    | { state: "admin" };

export default function AdminPage() {
    // The context user is also null while the session loads, so the page asks the API itself.
    const { user } = useAuth();
    const [access, setAccess] = useState<Access>({ state: "loading" });

    useEffect(() => {
        let current = true;
        new UsersService(clientAuthProvider()).getCurrentUser()
            .then((me): Access => {
                if (!me) return { state: "loggedOut" };
                return me.authorities?.some(a => a.authority === "ROLE_ADMIN")
                    ? { state: "admin" }
                    : { state: "forbidden" };
            })
            .catch((error): Access => {
                if (isHalError(error, 401)) return { state: "loggedOut" };
                return { state: isHalError(error, 403) ? "forbidden" : "failed" };
            })
            .then(result => {
                if (current) setAccess(result);
            });
        return () => {
            current = false;
        };
    }, [user?.username]);

    return (
        <PageShell width="medium">
            <PageHeader eyebrow="Moderation" title="Admin" />
            {access.state === "loading" && <LoadingNote>Checking your account…</LoadingNote>}
            {access.state === "loggedOut" && (
                <p role="alert" className="rounded-lg border-2 border-line bg-sun px-4 py-3 font-semibold">
                    <Link href="/login" className="underline underline-offset-4">Log in</Link> with
                    an admin account to see this page.
                </p>
            )}
            {access.state === "forbidden" && (
                <ErrorNote>Access denied. Only an active admin account can use this page.</ErrorNote>
            )}
            {access.state === "failed" && (
                <ErrorNote>Could not check your account. Reload the page to try again.</ErrorNote>
            )}
            {access.state === "admin" && (
                <>
                    <ReportedContent />
                    <UserModeration />
                </>
            )}
        </PageShell>
    );
}
