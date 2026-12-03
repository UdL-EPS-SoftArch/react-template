import { Resource } from "halfred";

export interface SubcategoryEntity {
    uri?: string;
    name: string;
}

export type Subcategory = SubcategoryEntity & Resource;

/** Body to create a subcategory (admin only). `category` is a URI. */
export type SubcategoryPayload = Pick<SubcategoryEntity, "name"> & { category: string };
