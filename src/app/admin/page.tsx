"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isHalError } from "@/api/halClient";
import { UsersService } from "@/api/userApi";
import { useAuth } from "@/app/components/authentication";
import ReportedContent from "@/app/components/admin/ReportedContent";
import UserModeration from "@/app/components/admin/UserModeration";
import { clientAuthProvider } from "@/lib/authProvider";

type Access =
    | { state: "loading" }
    | { state: "loggedOut" }
    | { state: "forbidden" }
    | { state: "failed" }
    | { state: "admin"; username: string };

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
                    ? { state: "admin", username: me.username }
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
        <main className="min-h-screen bg-zinc-50 px-4 py-8 font-sans dark:bg-black">
            <div className="mx-auto grid w-full max-w-3xl gap-8">
                <h1 className="text-2xl font-semibold">Admin</h1>
                {access.state === "loading" && <p role="status" className="text-sm">Checking your account…</p>}
                {access.state === "loggedOut" && (
                    <p role="alert" className="text-sm">
                        <Link href="/login" className="text-blue-700 underline dark:text-blue-400">Log in</Link> with
                        an admin account to see this page.
                    </p>
                )}
                {access.state === "forbidden" && (
                    <p role="alert" className="text-sm text-red-600">
                        Access denied. Only an active admin account can use this page.
                    </p>
                )}
                {access.state === "failed" && (
                    <p role="alert" className="text-sm text-red-600">
                        Could not check your account. Reload the page to try again.
                    </p>
                )}
                {access.state === "admin" && (
                    <>
                        <ReportedContent />
                        <UserModeration currentUsername={access.username} />
                    </>
                )}
            </div>
        </main>
    );
}
