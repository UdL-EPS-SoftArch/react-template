import { EventList, EventPagination } from "./EventList";
import { Suspense } from "react";
import { getHal, HalError, isHalError, mergeHalArray } from "@/api/halClient";
import { serverAuthProvider } from "@/lib/authProvider";
import { EventDiscoveryService, pageNumber, type EventPage } from "@/api/eventDiscoveryApi";
import type { Category } from "@/types/category";
import type { Subcategory } from "@/types/subcategory";
import EventFilters, { type EventCategoryOption, type EventSubcategoryOption } from "./EventFilters";

type EventsPageProps = {
    searchParams: Promise<{
        page?: string | string[];
        keyword?: string | string[];
        category?: string | string[];
        subcategory?: string | string[];
    }>;
};

export default function EventsPage({ searchParams }: EventsPageProps) {
    return (
        <main className="min-h-screen bg-zinc-50 px-4 py-10 font-sans dark:bg-black">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
                <header className="space-y-2">
                    <h1 className="text-3xl font-semibold text-zinc-950 dark:text-zinc-50">Explore events</h1>
                    <p className="text-zinc-600 dark:text-zinc-400">
                        Discover activities around Lleida and plan trips to other destinations with fellow students.
                    </p>
                </header>
                <Suspense
                    fallback={
                        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
                            Loading event filters and results...
                        </p>
                    }
                >
                    <EventExplorer searchParams={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}

async function EventExplorer({ searchParams }: EventsPageProps) {
    const params = await searchParams;
    const keyword = firstQueryValue(params.keyword);
    const requestedCategory = firstQueryValue(params.category);
    const requestedSubcategoryUri = firstQueryValue(params.subcategory);
    let categories: EventCategoryOption[] = [];
    let subcategories: EventSubcategoryOption[] = [];
    let result: EventPage = { entries: [], page: 1, pages: 1, total: 0 };
    let selectedCategory: EventCategoryOption | undefined;
    let selectedSubcategory: EventSubcategoryOption | undefined;
    let invalidCategory = false;
    let invalidSubcategory = false;
    let errorMessage: string | undefined;

    try {
        const [categoryCollection, loadedSubcategories] = await Promise.all([
            getHal("/categories", serverAuthProvider),
            loadSubcategoryOptions(),
        ]);
        categories = mergeHalArray<Category>(categoryCollection.embeddedArray("categories") || [])
            .map((category) => ({ name: category.name, uri: category.uri }));
        subcategories = loadedSubcategories;
        selectedCategory = categories.find(
            (category) => category.name.toLocaleLowerCase() === requestedCategory.toLocaleLowerCase(),
        );
        invalidCategory = Boolean(requestedCategory && !selectedCategory);
        selectedSubcategory = subcategories.find((subcategory) => subcategory.uri === requestedSubcategoryUri);
        invalidSubcategory = Boolean(
            requestedSubcategoryUri &&
            (!selectedSubcategory ||
                (selectedCategory &&
                    selectedSubcategory.categoryName.toLocaleLowerCase() !== selectedCategory.name.toLocaleLowerCase())),
        );

        if (!invalidCategory && !invalidSubcategory) {
            result = await new EventDiscoveryService(serverAuthProvider).list(
                getEventsPath(keyword, selectedCategory?.name ?? selectedSubcategory?.categoryName ?? ""),
                pageNumber(params.page),
                selectedSubcategory?.uri,
            );
        }
    } catch (error) {
        if (isHalError(error, 403)) {
            errorMessage = "You do not have permission to view event data.";
        } else if (error instanceof HalError) {
            errorMessage = error.detail
                ? `Could not load event data (HTTP ${error.status}): ${error.detail}`
                : `Could not load event data (HTTP ${error.status}).`;
        } else if (error instanceof Error) {
            errorMessage = `Could not load event data: ${error.message}`;
        } else {
            errorMessage = "An unexpected error occurred while loading event data.";
        }
    }

    if (errorMessage) {
        return (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
                {errorMessage}
            </p>
        );
    }

    if (invalidCategory) {
        return (
            <>
                <EventFilters
                    key={`${requestedCategory}:${requestedSubcategoryUri}`}
                    categories={categories}
                    subcategories={subcategories}
                    keyword={keyword}
                />
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    That category is not available. Choose a category from the list and search again.
                </p>
            </>
        );
    }

    if (invalidSubcategory) {
        return (
            <>
                <EventFilters
                    key={`${selectedCategory?.name ?? ""}:${requestedSubcategoryUri}`}
                    categories={categories}
                    subcategories={subcategories}
                    keyword={keyword}
                    selectedCategory={selectedCategory?.name ?? ""}
                />
                <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
                    That subcategory is not available for the selected category. Choose a subcategory from the list and search again.
                </p>
            </>
        );
    }

    return (
        <>
            <EventFilters
                key={`${selectedCategory?.name ?? ""}:${selectedSubcategory?.uri ?? ""}`}
                categories={categories}
                subcategories={subcategories}
                keyword={keyword}
                selectedCategory={selectedCategory?.name ?? ""}
                selectedSubcategoryUri={selectedSubcategory?.uri ?? ""}
            />
            <p role="status" aria-live="polite" className="text-sm text-zinc-600 dark:text-zinc-400">
                Found {result.total} {result.total === 1 ? "event" : "events"}
                {keyword ? ` for "${keyword}"` : ""}
                {selectedSubcategory
                    ? ` in ${selectedSubcategory.categoryName} / ${selectedSubcategory.name}`
                    : selectedCategory
                        ? ` in ${selectedCategory.name}`
                        : ""}.
            </p>
            {result.total === 0 ? (
                <p className="rounded-lg border border-zinc-200 bg-white p-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    {keyword || selectedCategory || selectedSubcategory
                        ? "No events match your search. Try another keyword, category, or subcategory."
                        : "No events are available yet. Check back soon."}
                </p>
            ) : (
                <>
                    <EventList events={result.entries} />
                    <EventPagination result={result} path="/events"
                        filters={{ keyword, category: requestedCategory, subcategory: requestedSubcategoryUri }} />
                </>
            )}
        </>
    );
}

async function loadSubcategoryOptions(): Promise<EventSubcategoryOption[]> {
    const collection = await getHal("/subcategories?size=200", serverAuthProvider);
    const subcategories = mergeHalArray<Subcategory>(collection.embeddedArray("subcategories") || []);

    return Promise.all(subcategories.map(async (subcategory) => {
        if (!subcategory.uri) {
            throw new Error(`Subcategory "${subcategory.name}" has no URI.`);
        }
        const categoryResource = await getHal(subcategory.link("category").href, serverAuthProvider);
        const category = mergeHalArray<Category>([categoryResource])[0];
        return {
            uri: subcategory.uri,
            name: subcategory.name,
            categoryName: category.name,
        };
    }));
}

function firstQueryValue(value: string | string[] | undefined): string {
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function getEventsPath(keyword: string, category: string): string {
    if (keyword && category) {
        const params = new URLSearchParams({ keyword, category });
        return `/events/search/findByTitleContainingIgnoreCaseAndSubcategory_Category_NameIgnoreCase?${params}`;
    }

    if (keyword) {
        const params = new URLSearchParams({ keyword });
        return `/events/search/findByTitleContainingIgnoreCase?${params}`;
    }

    if (category) {
        const params = new URLSearchParams({ name: category });
        return `/events/search/findBySubcategory_Category_NameIgnoreCase?${params}`;
    }

    return "/events";
}
