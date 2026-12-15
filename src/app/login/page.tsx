"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, SubmitHandler } from "react-hook-form";
import { useAuth } from "@/app/components/authentication";
import { deleteCookie, setCookie } from "cookies-next";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { UsersService } from "@/api/userApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";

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
        const authorization = `Basic ${btoa(`${username}:${password}`)}`;
        // Secure is accepted on http://localhost by current browsers, so it can stay on in development.
        setCookie("MYAPP_AUTH", authorization, {
            path: "/",
            secure: true,
            sameSite: "strict",
            httpOnly: false,
        });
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
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>Log in</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {errorMessage && (
                                    <p role="alert" className="text-sm text-red-600">{errorMessage}</p>
                                )}

                                <div>
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        autoComplete="username"
                                        className="h-11"
                                        aria-invalid={errors.username ? true : undefined}
                                        {...register("username", { required: "Username is required." })}
                                    />
                                    {errors.username && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.username.message}</p>
                                    )}
                                </div>

                                <div>
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        autoComplete="current-password"
                                        className="h-11"
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", { required: "Password is required." })}
                                    />
                                    {errors.password && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <Button type="submit" className="mt-2 h-11 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Logging in..." : "Log in"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
