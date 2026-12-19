"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Password field with a show/hide button. The wrapper is a span so the field's error stays in the same block. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
    const [visible, setVisible] = useState(false);
    const Icon = visible ? EyeOff : Eye;

    return (
        <span className="relative block">
            <Input {...props} type={visible ? "text" : "password"} className={cn("pr-12", className)} />
            <button type="button" onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-lime">
                <Icon aria-hidden="true" className="size-5" />
            </button>
        </span>
    );
}
