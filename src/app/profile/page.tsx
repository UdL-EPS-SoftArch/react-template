"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FormProvider, useForm, SubmitHandler } from "react-hook-form";
import { CommunityOriginFields } from "@/app/components/CommunityOriginFields";
import { originDefaults, originPayload, type OriginFields } from "@/lib/communityOrigin";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/app/components/ui-kit/passwordInput";
import { Button } from "@/components/ui/button";
import { ProfileUpdate, UsersService } from "@/api/userApi";
import { detailProperties, isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import { setSessionCookie, useAuth } from "@/app/components/authentication";
import { User } from "@/types/user";
import { PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState, ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";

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

export default function ProfilePage() {
    const { setUser } = useAuth();
    const [user, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const form = useForm<FormValues & OriginFields>({
        defaultValues: { fullName: "", email: "", password: "", ...originDefaults() },
    });
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = form;

    useEffect(() => {
        let mounted = true;
        async function load() {
            try {
                const current = await new UsersService(clientAuthProvider()).getCurrentUser();
                if (!mounted) return;
                setCurrentUser(current);
                if (current) {
                    reset({ fullName: current.fullName ?? "", email: current.email ?? "", password: "", ...originDefaults(current) });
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

    const onSubmit: SubmitHandler<FormValues & OriginFields> = async (data) => {
        if (!user) return;
        setFormError(null);
        setSaved(false);

        // The password is sent only when the user typed a new one; an empty field keeps the current password.
        const changes: ProfileUpdate = { fullName: data.fullName, email: data.email };
        if (form.getFieldState("originCountry").isDirty || form.getFieldState("homeCity").isDirty ||
            form.getFieldState("showOnCommunityMap").isDirty) {
            Object.assign(changes, originPayload(data));
        }
        if (data.password) changes.password = data.password;

        try {
            const updated = await new UsersService(clientAuthProvider()).updateUser(user.username, changes);
            // The session cookie holds the old password; replace it so the user stays logged in.
            if (data.password) setSessionCookie(user.username, data.password);
            setCurrentUser(updated);
            setUser(updated);
            reset({ fullName: updated.fullName ?? "", email: updated.email ?? "", password: "", ...originDefaults(updated) });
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
            <PageShell width="narrow">
                <LoadingNote>Loading...</LoadingNote>
            </PageShell>
        );
    }

    if (!user) {
        return (
            <PageShell width="narrow">
                <EmptyState>{loadError ?? "Log in to see your profile."}</EmptyState>
                <Button asChild className="self-center">
                    <Link href="/login">Login</Link>
                </Button>
            </PageShell>
        );
    }

    return (
        <PageShell width="narrow">
                    <Card className="w-full">
                        <CardHeader className="justify-items-start">
                            <span aria-hidden="true"
                                  className="grid size-16 place-items-center rounded-full bg-violet font-display text-3xl font-extrabold uppercase shadow-glow-violet">
                                {user.username.charAt(0)}
                            </span>
                            <CardTitle>
                                <h1 className="text-3xl font-extrabold">Your profile</h1>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {formError && (
                                    <ErrorNote>{formError}</ErrorNote>
                                )}
                                {saved && (
                                    <p role="status" className="rounded-lg border-2 border-line bg-mint px-3 py-2 text-sm font-bold">Profile saved.</p>
                                )}

                                <div>
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        value={user.username}
                                        disabled
                                        readOnly
                                    />
                                    <p className="mt-1 text-sm text-muted-foreground">Username cannot be changed.</p>
                                </div>

                                <div>
                                    <Label htmlFor="fullName">Full name</Label>
                                    <Input
                                        id="fullName"
                                        autoComplete="name"
                                        aria-invalid={errors.fullName ? true : undefined}
                                        {...register("fullName", {
                                            required: "Full name is required.",
                                            maxLength: { value: 40, message: "Full name must be 40 characters or fewer." },
                                        })}
                                    />
                                    {errors.fullName && (
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.fullName.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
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
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.email.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">New password</Label>
                                    <PasswordInput
                                        id="password"
                                        autoComplete="new-password"
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", {
                                            validate: (value) =>
                                                !value || value.length >= 8 || "Password must be at least 8 characters.",
                                            maxLength: { value: 256, message: "Password must be 256 characters or fewer." },
                                        })}
                                    />
                                    <p className="mt-1 text-sm text-muted-foreground">Leave empty to keep your current password.</p>
                                    {errors.password && (
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.password.message}</p>
                                    )}
                                </div>

                                <FormProvider {...form}>
                                    <CommunityOriginFields />
                                </FormProvider>
                                <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Saving..." : "Save changes"}
                                </Button>

                                <Link href={`/users/${user.username}`} className="text-link inline-flex min-h-11 items-center text-sm">
                                    View public profile
                                </Link>
                            </form>
                        </CardContent>
                    </Card>
        </PageShell>
    );
}
