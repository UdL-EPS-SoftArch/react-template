"use client";

import { Button } from "@/components/ui/button";
import { PageShell } from "@/app/components/ui-kit/shell";
import { ErrorNote } from "@/app/components/ui-kit/states";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
    return (
        <PageShell width="narrow">
            <h1 className="text-4xl font-extrabold">Something went wrong</h1>
            <ErrorNote>Could not load this page. You may need to log in, or the server is unreachable.</ErrorNote>
            <Button type="button" className="self-start" onClick={reset}>Try again</Button>
        </PageShell>
    );
}
