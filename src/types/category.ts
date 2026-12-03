import { Resource } from "halfred";

export interface CategoryEntity {
    uri?: string;
    /** Unique. */
    name: string;
}

export type Category = CategoryEntity & Resource;

/** Body to create a category (admin only). */
export type CategoryPayload = Pick<CategoryEntity, "name">;
