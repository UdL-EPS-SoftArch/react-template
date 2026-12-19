"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { setSessionCookie, useAuth } from "@/app/components/authentication";
import { deleteCookie } from "cookies-next";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/app/components/ui-kit/passwordInput";
import { Button } from "@/components/ui/button";
import { UsersService } from "@/api/userApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import { AuthLayout } from "@/app/components/ui-kit/auth";
import { ErrorNote } from "@/app/components/ui-kit/states";

type FormValues = {
    username: string;
    password: string;
};

function loginErrorMessage(err: unknown): string {
    if (isHalError(err, 401)) return "Wrong username or password.";
    if (isHalError(err, 403)) return "This account is suspended. Contact an administrator.";
    return "Login failed. Check your connection and try again.";
}

export default function LoginPage() {
    const router = useRouter();
    const { setUser } = useAuth();
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>();
    const [ errorMessage, setErrorMessage ] = useState<string | null>(null);

    async function login(username: string, password: string) {
        setSessionCookie(username, password);
        const service = new UsersService(clientAuthProvider());
        // getCurrentUser() returns null when there is no session cookie; treat that as a failed login.
        const user = await service.getCurrentUser();
        if (!user) throw new Error("No session after login");
        setUser(user);
    }

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        setErrorMessage(null);
        try {
            await login(data.username, data.password);
            router.push(`/users/${data.username}`);
        } catch (err) {
            deleteCookie("MYAPP_AUTH", { path: "/" });
            setErrorMessage(loginErrorMessage(err));
        }
    };

    return (
        <AuthLayout headline="The night saved you a spot.">
                    <Card className="w-full">
                        <CardHeader>
                            <CardTitle>
                                <h1 className="text-3xl font-extrabold">Log in</h1>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {errorMessage && (
                                    <ErrorNote>{errorMessage}</ErrorNote>
                                )}

                                <div>
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        autoComplete="username"
                                        aria-invalid={errors.username ? true : undefined}
                                        {...register("username", { required: "Username is required." })}
                                    />
                                    {errors.username && (
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.username.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">Password</Label>
                                    <PasswordInput
                                        id="password"
                                        autoComplete="current-password"
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", { required: "Password is required." })}
                                    />
                                    {errors.password && (
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.password.message}</p>
                                    )}
                                </div>

                                <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Logging in..." : "Log in"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
        </AuthLayout>
    );
}
