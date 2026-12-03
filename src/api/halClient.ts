import halfred, {Resource} from "halfred";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.API_BASE_URL || "http://127.0.0.1:8080";

export function mergeHal<T>(obj: Resource): (T & Resource) {
    return Object.assign(obj, halfred.parse(obj)) as T & Resource;
}

export function mergeHalArray<T>(objs: Resource[]): (T & Resource)[] {
    return objs.map(o => Object.assign(o, halfred.parse(o)) as T & Resource);
}

/**
 * Thrown for any non-2xx response. Check `status` (400, 403, 404, ...) to decide what to show.
 */
export class HalError extends Error {
    constructor(
        message: string,
        readonly status: number,
        readonly url: string,
        /** Explanation sent by the API, when there is one. */
        readonly detail?: string,
    ) {
        super(message);
        this.name = "HalError";
    }
}

export function isHalError(error: unknown, status?: number): error is HalError {
    return error instanceof HalError && (status === undefined || error.status === status);
}

// Error bodies may be empty or not JSON, so reading them must never hide the HTTP status.
async function readErrorDetail(res: Response): Promise<string | undefined> {
    try {
        const body = await res.json();
        // Bean validation failures: { errors: [{ property, message }] }
        if (Array.isArray(body?.errors) && body.errors.length > 0) {
            return body.errors
                .map((e: { property?: string; message?: string }) =>
                    [e.property, e.message].filter(Boolean).join(": "))
                .join("; ");
        }
        return typeof body?.message === "string" && body.message ? body.message : undefined;
    } catch {
        return undefined;
    }
}

export async function getHal(path: string, authProvider: { getAuth: () => Promise<string | null> }) {
    const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    const authorization = await authProvider.getAuth();
    const res = await fetch(url, {
        headers: {
            "Accept": "application/hal+json",
            ...(authorization ? { Authorization: authorization } : {}), },
        cache: "no-store",
    });
    if (!res.ok) {
        throw new HalError(`HTTP ${res.status} fetching ${url}`, res.status, url, await readErrorDetail(res));
    }
    return halfred.parse(await res.json());
}

export async function postHal(path: string, body: object, authProvider: { getAuth: () => Promise<string | null> }) {
    const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    const authorization = await authProvider.getAuth();
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/hal+json",
            ...(authorization ? { Authorization: authorization } : {}), },
        body: JSON.stringify(body),
        cache: "no-store",
    });
    if (!res.ok) {
        throw new HalError(`HTTP ${res.status} posting to ${url}`, res.status, url, await readErrorDetail(res));
    }
    return halfred.parse(await res.json());
}
