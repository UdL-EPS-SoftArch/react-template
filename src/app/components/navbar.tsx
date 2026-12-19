"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/app/components/authentication";
import Loginbar from "@/app/components/loginbar";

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
        <nav className="bg-white border-b shadow-sm dark:bg-black">
            <div className="max-w-7xl mx-auto px-6 py-2 flex flex-wrap items-center gap-6">
                <Link href="/" className="inline-flex min-h-11 items-center font-bold text-lg text-blue-600">
                    VibeCheck
                </Link>

                <div className="flex flex-wrap gap-2">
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
                                    className={
                                        active
                                            ? "inline-flex min-h-11 items-center px-2 text-blue-600 font-medium border-b-2 border-blue-600"
                                            : "inline-flex min-h-11 items-center px-2 text-gray-600 hover:text-gray-900 transition"
                                    }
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
