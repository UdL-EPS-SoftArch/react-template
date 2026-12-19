import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState } from "@/app/components/ui-kit/states";

export default function NotFound() {
    return (
        <PageShell width="narrow">
            <h1 className="text-center text-5xl font-extrabold">Page not found</h1>
            <EmptyState>This page does not exist or has moved.</EmptyState>
            <Button asChild className="self-center">
                <Link href="/">Back to the start</Link>
            </Button>
        </PageShell>
    );
}
