"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, SubmitHandler } from "react-hook-form";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ProfileUpdate, UsersService } from "@/api/userApi";
import { detailProperties, isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import { setSessionCookie, useAuth } from "@/app/components/authentication";
import { User } from "@/types/user";

type FormValues = {
    fullName: string;
    email: string;
    password: string;
};

type Field = keyof FormValues;

const FIELDS: Field[] = ["fullName", "email", "password"];

const FIELD_ERRORS: Record<Field, string> = {
    fullName: "Full name is required (max 40 characters).",
    email: "Enter a valid email address.",
    password: "Password must be at least 8 characters.",
};

const inputClass = "h-11";

export default function ProfilePage() {
    const { setUser } = useAuth();
    const [user, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({ defaultValues: { fullName: "", email: "", password: "" } });

    useEffect(() => {
        let mounted = true;
        async function load() {
            try {
                const current = await new UsersService(clientAuthProvider()).getCurrentUser();
                if (!mounted) return;
                setCurrentUser(current);
                if (current) {
                    reset({ fullName: current.fullName ?? "", email: current.email ?? "", password: "" });
                }
            } catch {
                if (mounted) setLoadError("Could not load your profile. Try again.");
            } finally {
                if (mounted) setLoading(false);
            }
        }
        load();
        return () => {
            mounted = false;
        };
    }, [reset]);

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        if (!user) return;
        setFormError(null);
        setSaved(false);

        // The password is sent only when the user typed a new one; an empty field keeps the current password.
        const changes: ProfileUpdate = { fullName: data.fullName, email: data.email };
        if (data.password) changes.password = data.password;

        try {
            const updated = await new UsersService(clientAuthProvider()).updateUser(user.username, changes);
            // The session cookie holds the old password; replace it so the user stays logged in.
            if (data.password) setSessionCookie(user.username, data.password);
            setCurrentUser(updated);
            setUser(updated);
            reset({ fullName: updated.fullName ?? "", email: updated.email ?? "", password: "" });
            setSaved(true);
        } catch (err) {
            if (isHalError(err, 409)) {
                setError("email", { message: "This email is already in use." });
                return;
            }
            if (isHalError(err, 400)) {
                const fields = detailProperties(err.detail).filter((p): p is Field => FIELDS.includes(p as Field));
                if (fields.length === 0) {
                    setFormError("Check the highlighted fields and try again.");
                }
                fields.forEach((field) => setError(field, { message: FIELD_ERRORS[field] }));
                return;
            }
            if (isHalError(err, 403)) {
                setFormError("You can only edit your own profile.");
                return;
            }
            setFormError("Could not save your profile. Try again.");
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
                <p>Loading...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 font-sans dark:bg-black">
                <p>{loadError ?? "Log in to see your profile."}</p>
                <Link href="/login" className="inline-flex min-h-11 items-center px-4 bg-blue-600 text-white rounded hover:bg-blue-700">
                    Login
                </Link>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>
                                <h1 className="text-2xl font-semibold leading-none">Your profile</h1>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {formError && (
                                    <p role="alert" className="text-sm text-red-600">{formError}</p>
                                )}
                                {saved && (
                                    <p role="status" className="text-sm text-green-700">Profile saved.</p>
                                )}

                                <div>
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        value={user.username}
                                        disabled
                                        readOnly
                                        className={inputClass}
                                    />
                                    <p className="text-sm text-gray-600 mt-1">Username cannot be changed.</p>
                                </div>

                                <div>
                                    <Label htmlFor="fullName">Full name</Label>
                                    <Input
                                        id="fullName"
                                        autoComplete="name"
                                        className={inputClass}
                                        aria-invalid={errors.fullName ? true : undefined}
                                        {...register("fullName", {
                                            required: "Full name is required.",
                                            maxLength: { value: 40, message: "Full name must be 40 characters or fewer." },
                                        })}
                                    />
                                    {errors.fullName && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.fullName.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        className={inputClass}
                                        aria-invalid={errors.email ? true : undefined}
                                        {...register("email", {
                                            required: "Email is required.",
                                            pattern: {
                                                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                message: "Enter a valid email address.",
                                            },
                                        })}
                                    />
                                    {errors.email && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.email.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">New password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        autoComplete="new-password"
                                        className={inputClass}
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", {
                                            validate: (value) =>
                                                !value || value.length >= 8 || "Password must be at least 8 characters.",
                                            maxLength: { value: 256, message: "Password must be 256 characters or fewer." },
                                        })}
                                    />
                                    <p className="text-sm text-gray-600 mt-1">Leave empty to keep your current password.</p>
                                    {errors.password && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <Button type="submit" className="mt-2 h-11 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Saving..." : "Save changes"}
                                </Button>

                                <Link href={`/users/${user.username}`} className="text-sm text-blue-600 underline min-h-11 inline-flex items-center">
                                    View public profile
                                </Link>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
