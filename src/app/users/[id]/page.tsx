"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { UsersService } from "@/api/userApi";
import { clientAuthProvider } from "@/lib/authProvider";
import { User } from "@/types/user";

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
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
                <p>Loading...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
                <p>{error ?? "User not found."}</p>
            </div>
        );
    }

    const isOwnProfile = viewer?.username === user.username;

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main
                className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <div className="space-y-4 w-full">
                        <h1 className="text-2xl font-semibold">{user.username}</h1>

                        {user.fullName && (
                            <p className="text-gray-700">
                                <strong>Full name:</strong> {user.fullName}
                            </p>
                        )}

                        {/* The API returns every user's email to logged-in users; show it only on your own profile. */}
                        {isOwnProfile && user.email && (
                            <p className="text-gray-700">
                                <strong>Email:</strong> {user.email}
                            </p>
                        )}

                        {isOwnProfile && (
                            <Link href="/profile"
                                  className="inline-flex min-h-11 items-center px-4 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                                Edit your profile
                            </Link>
                        )}

                        {error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
