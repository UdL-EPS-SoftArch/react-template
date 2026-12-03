import { Resource } from "halfred";

export interface AuthorityEntity {
    authority: string;
}

export interface UserEntity {
    uri?: string;
    username: string;
    email?: string;
    password?: string;
    /** Required by the API when registering (max 40 characters). */
    fullName?: string;
    readonly admin?: boolean;
    readonly suspended?: boolean;
    authorities?: AuthorityEntity[];
}

export type User = UserEntity & Resource;
