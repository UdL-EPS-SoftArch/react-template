"use client";
import { createContext, useContext, useState } from "react";
import { setCookie } from "cookies-next";
import {User} from "@/types/user";

/**
 * Stores the Basic credentials that the API client sends with each request.
 * Call it again after a password change, or the old password logs the user out.
 */
export function setSessionCookie(username: string, password: string) {
    const authorization = `Basic ${btoa(`${username}:${password}`)}`;
    // Secure is accepted on http://localhost by current browsers, so it can stay on in development.
    setCookie("MYAPP_AUTH", authorization, {
        path: "/",
        secure: true,
        sameSite: "strict",
        httpOnly: false,
    });
}

type AuthContextType = {
    user: User | null;
    setUser: (u: User | null) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children, }: Readonly<{ children: React.ReactNode; }>) {
    const [user, setUser] = useState<User | null>(null);
    return (
        <AuthContext.Provider value={{ user, setUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be inside AuthProvider");
    return ctx;
}
