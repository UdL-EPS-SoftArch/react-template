import Link from "next/link";
import {UsersService} from "@/api/userApi";
import {serverAuthProvider} from "@/lib/authProvider";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState } from "@/app/components/ui-kit/states";

export default async function UsersPage() {
    const service = new UsersService(serverAuthProvider)
    const users = await service.getUsers();
    return (
        <PageShell width="medium">
            <PageHeader eyebrow="Community" title="Users" />
            {users.length === 0 ? (
                <EmptyState>No users yet.</EmptyState>
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                    {users.map((user, i) => (
                        <li key={i} className="surface grid gap-1 p-4 wrap-anywhere">
                            <Link className="text-link w-fit" href={`/users/${user.username}`}>
                                {user.username}
                            </Link>
                            {user.email && (
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </PageShell>
    );
}
