"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { UsersService } from "@/api/userApi";
import { clientAuthProvider } from "@/lib/authProvider";
import { User } from "@/types/user";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState, ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";

export default function UserDetailPage() {
    const params = useParams();
    const userId = params?.id as string;

    const [user, setUser] = useState<User | null>(null);
    const [viewer, setViewer] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchUser() {
            setLoading(true);
            setError(null);
            try {
                const service = new UsersService(clientAuthProvider());
                const [found, current] = await Promise.all([
                    service.getUserById(userId),
                    service.getCurrentUser().catch(() => null),
                ]);
                setUser(found);
                setViewer(current);
            } catch (err) {
                console.error(err);
                setError("Failed to load user data.");
            } finally {
                setLoading(false);
            }
        }
        fetchUser();
    }, [userId]);

    if (loading) {
        return (
            <PageShell width="narrow">
                <LoadingNote>Loading...</LoadingNote>
            </PageShell>
        );
    }

    if (!user) {
        return (
            <PageShell width="narrow">
                <EmptyState>{error ?? "User not found."}</EmptyState>
            </PageShell>
        );
    }

    const isOwnProfile = viewer?.username === user.username;

    return (
        <PageShell width="narrow">
            <div className="surface grid justify-items-start gap-4 p-6 wrap-anywhere sm:p-8">
                <span aria-hidden="true"
                      className="grid size-20 -rotate-3 place-items-center rounded-xl border-2 border-ink bg-bubblegum font-display text-4xl font-extrabold uppercase shadow-hard-sm">
                    {user.username.charAt(0)}
                </span>
                <h1 className="text-4xl font-extrabold tracking-tight">{user.username}</h1>

                {user.fullName && (
                    <p>
                        <strong>Full name:</strong> {user.fullName}
                    </p>
                )}

                {/* The API returns every user's email to logged-in users; show it only on your own profile. */}
                {isOwnProfile && user.email && (
                    <p>
                        <strong>Email:</strong> {user.email}
                    </p>
                )}

                {isOwnProfile && (
                    <Button asChild>
                        <Link href="/profile">Edit your profile</Link>
                    </Button>
                )}

                {error && <ErrorNote>{error}</ErrorNote>}
            </div>
        </PageShell>
    );
}
