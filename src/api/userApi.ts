import { getHal, mergeHal, mergeHalArray, patchHal, postHal } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";
import type { CommunityOrigin, User } from "@/types/user";

/** Fields a user may change on their own profile. The username is immutable. */
export interface ProfileUpdate extends CommunityOrigin {
    fullName?: string;
    email?: string;
    /** Plain-text new password; omit it to keep the current one. */
    password?: string;
}

export class UsersService {
    constructor(private authProvider: AuthProvider) {
    }

    async getUsers(): Promise<User[]> {
        const resource = await getHal('/users', this.authProvider);
        const embedded = resource.embeddedArray('users') || [];
        return mergeHalArray<User>(embedded);
    }

    async getUserById(id: string): Promise<User> {
        const resource = await getHal(`/users/${id}`, this.authProvider);
        return mergeHal<User>(resource);
    }

    async getCurrentUser(): Promise<User|null> {
        if (!await this.authProvider.getAuth()) {
            return null;
        }
        const resource = await getHal('/identity', this.authProvider);
        return mergeHal<User>(resource);
    }

    async createUser(user: User): Promise<User> {
        const resource = await postHal('/users', user, this.authProvider);
        return mergeHal<User>(resource);
    }

    /** Partial update: only the fields in `changes` are sent. Other users get 403. */
    async updateUser(username: string, changes: ProfileUpdate): Promise<User> {
        const resource = await patchHal(`/users/${encodeURIComponent(username)}`, changes, this.authProvider);
        return mergeHal<User>(resource);
    }
}
