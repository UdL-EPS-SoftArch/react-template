"use client";

import React, { useState } from "react";
import { FormProvider, useForm, SubmitHandler } from "react-hook-form";
import { CommunityOriginFields } from "@/app/components/CommunityOriginFields";
import { originDefaults, originPayload, type OriginFields } from "@/lib/communityOrigin";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/app/components/ui-kit/passwordInput";
import { Button } from "@/components/ui/button";
import { User } from "@/types/user";
import { UsersService } from "@/api/userApi";
import { detailProperties, isHalError } from "@/api/halClient";
import { clientAuthProvider } from "@/lib/authProvider";
import { AuthLayout } from "@/app/components/ui-kit/auth";
import { ErrorNote } from "@/app/components/ui-kit/states";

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
    return detailProperties(detail).filter((prop): prop is Field => FIELDS.includes(prop as Field));
}

export default function RegistrationPage() {
    const router = useRouter();
    const service = new UsersService(clientAuthProvider());
    const [formError, setFormError] = useState<string | null>(null);

    const form = useForm<FormValues & OriginFields>({ defaultValues: originDefaults() });
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = form;

    const onSubmit: SubmitHandler<FormValues & OriginFields> = async (data) => {
        setFormError(null);
        try {
            await service.createUser({
                username: data.username,
                fullName: data.fullName,
                email: data.email,
                password: data.password,
                ...originPayload(data),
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
        <AuthLayout headline="Get your name on the list.">
                    <Card className="w-full">
                        <CardHeader>
                            <CardTitle>
                                <h1 className="text-3xl font-extrabold">Create an account</h1>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                                {formError && (
                                    <ErrorNote>{formError}</ErrorNote>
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
                                    <Label htmlFor="password">Password</Label>
                                    <PasswordInput
                                        id="password"
                                        autoComplete="new-password"
                                        aria-invalid={errors.password ? true : undefined}
                                        {...register("password", {
                                            required: "Password is required.",
                                            minLength: { value: 8, message: "Password must be at least 8 characters." },
                                            maxLength: { value: 256, message: "Password must be 256 characters or fewer." },
                                        })}
                                    />
                                    {errors.password && (
                                        <p role="alert" className="mt-1 text-sm font-semibold text-destructive">{errors.password.message}</p>
                                    )}
                                </div>

                                <FormProvider {...form}>
                                    <CommunityOriginFields required />
                                </FormProvider>
                                <Button type="submit" size="lg" className="mt-2 w-full" disabled={isSubmitting}>
                                    {isSubmitting ? "Creating account..." : "Create account"}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
        </AuthLayout>
    );
}
