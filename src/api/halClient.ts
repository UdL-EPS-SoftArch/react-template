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

/** Property names from a validation detail such as "email: <message>; password: <message>". */
export function detailProperties(detail?: string): string[] {
    if (!detail) return [];
    return detail
        .split("; ")
        .map((part) => {
            const separator = part.indexOf(": ");
            return separator > 0 ? part.slice(0, separator) : "";
        })
        .filter(Boolean);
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
    const request = (credentials: string | null) => fetch(url, {
        headers: {
            "Accept": "application/hal+json",
            ...(credentials ? { Authorization: credentials } : {}), },
        cache: "no-store",
    });
    let res = await request(authorization);
    // The API rejects outdated credentials even on public reads, so retry those anonymously.
    if (res.status === 401 && authorization) {
        res = await request(null);
    }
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

/** Partial update: only the properties present in `body` change. */
export async function patchHal(path: string, body: object, authProvider: { getAuth: () => Promise<string | null> }) {
    const res = await send("PATCH", path, authProvider, "application/json", JSON.stringify(body));
    return halfred.parse(await res.json());
}

/** Deletes a resource, or one association link, e.g. `/events/1/participants/{username}` to leave an event. */
export async function deleteHal(path: string, authProvider: { getAuth: () => Promise<string | null> }): Promise<void> {
    await send("DELETE", path, authProvider);
}

/**
 * Manages association links with a `text/uri-list` body.
 * POST adds to a collection (e.g. joining: `/events/1/participants` with the user URI); PUT replaces the association.
 */
export async function sendUriList(
    path: string,
    uris: string[],
    authProvider: { getAuth: () => Promise<string | null> },
    method: "POST" | "PUT" = "POST",
): Promise<void> {
    await send(method, path, authProvider, "text/uri-list", uris.join("\n"));
}

async function send(
    method: "PATCH" | "DELETE" | "POST" | "PUT",
    path: string,
    authProvider: { getAuth: () => Promise<string | null> },
    contentType?: string,
    body?: string,
): Promise<Response> {
    const url = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
    const authorization = await authProvider.getAuth();
    const res = await fetch(url, {
        method,
        headers: {
            ...(contentType ? { "Content-Type": contentType } : {}),
            "Accept": "application/hal+json",
            ...(authorization ? { Authorization: authorization } : {}), },
        body,
        cache: "no-store",
    });
    if (!res.ok) {
        throw new HalError(`HTTP ${res.status} on ${method} ${url}`, res.status, url, await readErrorDetail(res));
    }
    return res;
}
