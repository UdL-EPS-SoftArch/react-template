import { useCallback, useEffect, useRef, useState } from "react";
import type { Page } from "@/api/adminApi";
import { adminErrorMessage } from "@/app/components/admin/adminErrors";

/**
 * Keeps one server page in state. The current page stays visible while another one loads,
 * and only the answer to the latest request is shown. Both `fetchPage` and `firstPath` must be stable.
 */
export function usePagedList<T>(fetchPage: (path: string) => Promise<Page<T>>, firstPath: string) {
    const [page, setPage] = useState<Page<T> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const currentPath = useRef(firstPath);
    const lastRequest = useRef(0);

    const load = useCallback((path: string) => {
        const request = ++lastRequest.current;
        currentPath.current = path;
        return fetchPage(path)
            .then(result => {
                if (request !== lastRequest.current) return;
                currentPath.current = result.self;
                setPage(result);
                setError(null);
                setLoading(false);
            })
            .catch(e => {
                if (request !== lastRequest.current) return;
                setError(adminErrorMessage(e));
                setLoading(false);
            });
    }, [fetchPage]);

    useEffect(() => {
        load(firstPath);
    }, [load, firstPath]);

    const open = useCallback((path: string) => {
        setLoading(true);
        return load(path);
    }, [load]);

    const reload = useCallback(() => open(currentPath.current), [open]);

    return { page, error, loading, open, reload };
}
