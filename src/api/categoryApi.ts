import { getHal, mergeHalArray } from "./halClient";
import type { AuthProvider } from "@/lib/authProvider";
import type { Category } from "@/types/category";
import type { Subcategory } from "@/types/subcategory";

export type CategoryOption = { name: string; uri?: string };
export type SubcategoryOption = { uri: string; name: string; categoryName: string };

export class CategoryService {
    constructor(private readonly auth: AuthProvider) {}

    async listCategories(): Promise<CategoryOption[]> {
        const collection = await getHal("/categories", this.auth);
        return mergeHalArray<Category>(collection.embeddedArray("categories") || [])
            .map(({ name, uri }) => ({ name, uri }));
    }

    /** Every subcategory with the name of its category. */
    async listSubcategories(): Promise<SubcategoryOption[]> {
        const collection = await getHal("/subcategories?size=200", this.auth);
        const subcategories = mergeHalArray<Subcategory>(collection.embeddedArray("subcategories") || []);

        return Promise.all(subcategories.map(async (subcategory) => {
            if (!subcategory.uri) {
                throw new Error(`Subcategory "${subcategory.name}" has no URI.`);
            }
            const categoryResource = await getHal(subcategory.link("category").href, this.auth);
            const [category] = mergeHalArray<Category>([categoryResource]);
            return { uri: subcategory.uri, name: subcategory.name, categoryName: category.name };
        }));
    }
}
