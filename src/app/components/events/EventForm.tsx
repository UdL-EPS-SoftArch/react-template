"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EventActionService } from "@/api/eventActionApi";
import { isHalError } from "@/api/halClient";
import { localInputToIso } from "@/lib/dateUtils";
import { clientAuthProvider } from "@/lib/authProvider";
import type { Subcategory } from "@/types/subcategory";
import type { EventFormValues } from "@/types/eventForm";

type Props = {
    /** Pre-filled values (used by the edit form). */
    defaultValues?: Partial<EventFormValues>;
    submitLabel: string;
    submittingLabel: string;
    /** Throw to show an error; resolve to signal success. */
    onSubmit: (values: EventFormValues) => Promise<void>;
};

const selectClass =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-base focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

function validateFutureDate(value: string, unchangedValue?: string): string | true {
    // The API only requires a future date when the date is changed.
    if (unchangedValue !== undefined && value === unchangedValue) return true;
    try {
        return new Date(localInputToIso(value)).getTime() > Date.now() || "The date must be in the future";
    } catch {
        return "Enter a valid date and time";
    }
}

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return <p id={id} role="alert" className="text-sm text-red-600 mt-1">{message}</p>;
}

export function errorMessageFor(error: unknown): string {
    if (isHalError(error, 401)) return "You must be logged in to do this.";
    if (isHalError(error, 403)) return "You are not allowed to do this. Only the creator or an admin can change an event.";
    if (isHalError(error, 404)) return "This event no longer exists.";
    if (isHalError(error, 409) || isHalError(error, 412)) return "The event was changed by someone else. Reload and try again.";
    if (isHalError(error, 400)) return error.detail ?? "Some fields are not valid.";
    return "Something went wrong. Please try again.";
}

export default function EventForm({ defaultValues, submitLabel, submittingLabel, onSubmit }: Props) {
    const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } =
        useForm<EventFormValues>({ defaultValues });
    const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
    const [loadError, setLoadError] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    useEffect(() => {
        new EventActionService(clientAuthProvider()).getSubcategories()
            .then(setSubcategories)
            .catch(() => setLoadError(true));
    }, []);

    // The select cannot hold a value until its options exist, so re-apply the pre-filled one once they load.
    useEffect(() => {
        if (subcategories.length > 0 && defaultValues?.subcategory) {
            setValue("subcategory", defaultValues.subcategory);
        }
    }, [subcategories, defaultValues?.subcategory, setValue]);

    async function submit(values: EventFormValues) {
        setFormError(null);
        try {
            await onSubmit(values);
        } catch (e) {
            setFormError(errorMessageFor(e));
        }
    }

    return (
        <form onSubmit={handleSubmit(submit)} className="grid w-full gap-4" noValidate>
            {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}

            <div>
                <Label htmlFor="title">Title</Label>
                <Input id="title" aria-describedby="title-error"
                       {...register("title", { required: "Title is required", validate: v => !!v.trim() || "Title is required" })} />
                <FieldError id="title-error" message={errors.title?.message} />
            </div>

            <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" rows={4} aria-describedby="description-error"
                          {...register("description", {
                              required: "Description is required",
                              maxLength: { value: 500, message: "Description must be at most 500 characters" },
                              validate: v => !!v.trim() || "Description is required",
                          })} />
                <FieldError id="description-error" message={errors.description?.message} />
            </div>

            <div>
                <Label htmlFor="address">Address</Label>
                <Input id="address" aria-describedby="address-error"
                       {...register("address", { required: "Address is required", validate: v => !!v.trim() || "Address is required" })} />
                <FieldError id="address-error" message={errors.address?.message} />
            </div>

            <div>
                <Label htmlFor="dateTime">Date and time</Label>
                <Input id="dateTime" type="datetime-local" aria-describedby="dateTime-error"
                       {...register("dateTime", {
                           required: "Date and time is required",
                           validate: v => validateFutureDate(v, defaultValues?.dateTime),
                       })} />
                <FieldError id="dateTime-error" message={errors.dateTime?.message} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="maxParticipants">Max participants</Label>
                    <Input id="maxParticipants" type="number" inputMode="numeric" min={1} step={1}
                           aria-describedby="maxParticipants-error"
                           {...register("maxParticipants", {
                               required: "Max participants is required",
                               validate: v => (Number.isInteger(Number(v)) && Number(v) >= 1) || "Must be a whole number of at least 1",
                           })} />
                    <FieldError id="maxParticipants-error" message={errors.maxParticipants?.message} />
                </div>
                <div>
                    <Label htmlFor="estimatedCost">Estimated cost (€)</Label>
                    <Input id="estimatedCost" type="number" inputMode="decimal" min={0} step="0.01"
                           aria-describedby="estimatedCost-error"
                           {...register("estimatedCost", {
                               required: "Estimated cost is required (0 if free)",
                               validate: v => Number(v) >= 0 || "Cost cannot be negative",
                           })} />
                    <FieldError id="estimatedCost-error" message={errors.estimatedCost?.message} />
                </div>
            </div>

            <div>
                <Label htmlFor="subcategory">Subcategory</Label>
                <select id="subcategory" className={selectClass} aria-describedby="subcategory-error"
                        {...register("subcategory", { required: "Choose a subcategory" })}>
                    <option value="">Select a subcategory…</option>
                    {subcategories.map(s => <option key={s.uri} value={s.uri}>{s.name}</option>)}
                </select>
                {loadError && <p role="alert" className="text-sm text-red-600 mt-1">Could not load subcategories.</p>}
                <FieldError id="subcategory-error" message={errors.subcategory?.message} />
            </div>

            <Button type="submit" className="mt-2 min-h-11" disabled={isSubmitting || subcategories.length === 0}>
                {isSubmitting ? submittingLabel : submitLabel}
            </Button>
        </form>
    );
}
