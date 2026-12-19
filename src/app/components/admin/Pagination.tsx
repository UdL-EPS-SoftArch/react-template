import { Button } from "@/components/ui/button";
import type { Page } from "@/api/adminApi";

type Props = {
    label: string;
    page: Page<unknown>;
    disabled: boolean;
    onOpen: (path: string) => void;
};

export default function Pagination({ label, page, disabled, onOpen }: Props) {
    const { prev, next } = page;
    if (page.totalPages <= 1) return null;
    return (
        <nav aria-label={label} className="flex items-center justify-between gap-3 text-sm">
            <Button type="button" variant="outline" className="min-h-11" disabled={disabled || !prev}
                    onClick={() => prev && onOpen(prev)}>Previous</Button>
            <span aria-live="polite">Page {page.number} of {page.totalPages}</span>
            <Button type="button" variant="outline" className="min-h-11" disabled={disabled || !next}
                    onClick={() => next && onOpen(next)}>Next</Button>
        </nav>
    );
}
