"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { clientAuthProvider } from "@/lib/authProvider";
import { UsersService } from "@/api/userApi";
import { deleteCookie } from "cookies-next";
import { useAuth } from "@/app/components/authentication";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser } from "@fortawesome/free-solid-svg-icons";

export default function Loginbar() {
    const router = useRouter();

    function logout() {
        deleteCookie("MYAPP_AUTH", { path: "/" });
        setUser(null);
        router.push("/");
    }

    const {user, setUser} = useAuth();

    useEffect(() => {
        let mounted = true;

        async function load() {
            try {
                const service = new UsersService(clientAuthProvider());
                const user = await service.getCurrentUser();
                setUser(user ?? null);
            } catch {
                if (mounted) setUser(null);
            }
        }

        load();
        return () => {
            mounted = false;
        };
    }, []);

    if (user) {
        return (
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                    <Avatar aria-hidden="true" className="hidden size-9 items-center justify-center rounded-full border-2 border-ink bg-bubblegum sm:flex">
                        <FontAwesomeIcon icon={faUser} className="h-4 w-4"/>
                    </Avatar>
                    <Link href={`/users/${user.username}`}
                          className="inline-flex min-h-11 max-w-40 items-center font-bold underline-offset-4 hover:underline">
                        <span className="truncate">{user.username ?? "User"}</span>
                    </Link>
                </div>
                <Button type="button" variant="outline" onClick={logout}>
                    Logout
                </Button>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
                <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
                <Link href="/users/register">Register</Link>
            </Button>
        </div>
    )

}
