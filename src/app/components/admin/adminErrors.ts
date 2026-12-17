import { isHalError } from "@/api/halClient";

export function adminErrorMessage(error: unknown): string {
    if (isHalError(error, 401)) return "Your session is not valid. Log in again.";
    if (isHalError(error, 403)) return "You need an active admin account to do this.";
    if (isHalError(error, 404)) return "This item no longer exists.";
    return "Something went wrong. Please try again.";
}
