"use client";

import React, { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User } from "@/types/user";
import { UsersService } from "@/api/userApi";
import { isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";

type FormValues = {
    username: string;
    fullName: string;
    email: string;
    password: string;
};

type Field = keyof FormValues;

const FIELDS: Field[] = ["username", "fullName", "email", "password"];

// Messages shown by the form for server-side validation errors, per field.
const FIELD_ERRORS: Record<Field, string> = {
    username: "Username is required.",
    fullName: "Full name is required (max 40 characters).",
    email: "Enter a valid email address.",
    password: "Password must be at least 8 characters.",
};

// HalError.detail looks like "email: <message>; password: <message>".
function fieldsFromDetail(detail?: string): Field[] {
    if (!detail) return [];
    return detail
        .split("; ")
        .map((part) => part.slice(0, part.indexOf(": ")))
        .filter((prop): prop is Field => FIELDS.includes(prop as Field));
}

const inputClass = "h-11";

export default function RegistrationPage() {
    const router = useRouter();
    const service = new UsersService(clientAuthProvider());
    const [formError, setFormError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>();

    const onSubmit: SubmitHandler<FormValues> = async (data) => {
        setFormError(null);
        try {
            await service.createUser({
                username: data.username,
                fullName: data.fullName,
                email: data.email,
                password: data.password,
            } as User);
            router.push("/login");
        } catch (err) {
            if (isHalError(err, 409)) {
                // The API does not say which value is taken, so the message covers both.
                setError("username", { message: "This username or email is already registered." });
                return;
            }
            if (isHalError(err, 400)) {
                const fields = fieldsFromDetail(err.detail);
                if (fields.length === 0) {
                    setFormError("Check the highlighted fields and try again.");
                }
                fields.forEach((field) => setError(field, { message: FIELD_ERRORS[field] }));
                return;
            }
            setFormError("Registration failed. Check your connection and try again.");
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
            <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-16 px-16 bg-white dark:bg-black sm:items-start">
                <div className="flex flex-col items-center w-full gap-6 text-center sm:items-start sm:text-left">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle>Create an account</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {formError && (
                                    <p role="alert" className="text-sm text-red-600">{formError}</p>
                                )}

                                <div>
                                    <Label htmlFor="username">Username</Label>
                                    <Input
                                        id="username"
                                        autoComplete="username"
                                        className={inputClass}
                                        aria-invalid={errors.username ? true : undefined}
                                        {...register("username", { required: "Username is required." })}
                                    />
                                    {errors.username && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.username.message}</p>
                                    )}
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
                                    <Label htmlFor="password">Password</Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        autoComplete="new-password"
                                        className={inputClass}
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", {
                                            required: "Password is required.",
                                            minLength: { value: 8, message: "Password must be at least 8 characters." },
                                            maxLength: { value: 256, message: "Password must be 256 characters or fewer." },
                                        })}
                                    />
                                    {errors.password && (
                                        <p role="alert" className="text-sm text-red-600 mt-1">{errors.password.message}</p>
                                    )}
                                </div>

                                <Button type="submit" className="mt-2 h-11 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Creating account..." : "Create account"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
