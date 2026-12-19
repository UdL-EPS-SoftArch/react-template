"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/components/authentication";
import Loginbar from "@/app/components/loginbar";
import { cn } from "@/lib/utils";

export default function Navbar() {
    const pathname = usePathname();
    const {user} = useAuth();

    // Without `roles` a link is public; with `roles` it needs one of those authorities.
    const navLinks = [
        {href: "/", label: "Home"},
        {href: "/events", label: "Events"},
        {href: "/events/mine", label: "My Events", roles: ["ROLE_USER"]},
        {href: "/events/new", label: "New event", roles: ["ROLE_USER"]},
        {href: "/profile", label: "Profile", roles: ["ROLE_USER"]},
        {href: "/admin", label: "Admin", roles: ["ROLE_ADMIN"]}
    ];

    return (
        <nav aria-label="Main" className="border-b-2 border-ink bg-card">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
                <Link href="/" className="group inline-flex min-h-11 items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
                    <span aria-hidden="true"
                          className="grid size-9 -rotate-6 place-items-center rounded-lg border-2 border-ink bg-tangerine text-lg shadow-hard-sm transition-transform group-hover:rotate-6">
                        V
                    </span>
                    VibeCheck
                </Link>

                <div className="order-last flex w-full flex-wrap gap-1.5 lg:order-none lg:w-auto">
                    {navLinks
                        .filter(({roles}) =>
                            !roles || user?.authorities?.some(
                                userAuth => roles.includes(userAuth.authority)))
                        .map(({href, label}) => {
                            const active = pathname === href;
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "inline-flex min-h-11 items-center rounded-full border-2 px-3.5 text-sm font-bold transition-colors",
                                        active
                                            ? "border-ink bg-ink text-paper"
                                            : "border-transparent hover:border-ink hover:bg-lime",
                                    )}
                                >
                                    {label}
                                </Link>
                            );
                        })}
                </div>

                <div className="ml-auto">
                    <Loginbar/>
                </div>

            </div>
        </nav>
    );
}
