import { EventList, EventListSkeleton, EventPagination } from "./EventList";
import { PageHeader, PageShell } from "@/app/components/ui-kit/shell";
import { EmptyState, ErrorNote, LoadingNote } from "@/app/components/ui-kit/states";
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
        <PageShell>
            <PageHeader eyebrow="What's on" title="Explore events">
                Discover activities around Lleida and plan trips to other destinations with fellow students.
            </PageHeader>
            <Suspense
                fallback={
                    <div className="grid gap-5">
                        <LoadingNote>Loading event filters and results...</LoadingNote>
                        <EventListSkeleton />
                    </div>
                }
            >
                <EventExplorer searchParams={searchParams} />
            </Suspense>
        </PageShell>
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
        return <ErrorNote>{errorMessage}</ErrorNote>;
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
                <p role="alert" className="rounded-lg border-2 border-line bg-sun px-4 py-3 font-semibold">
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
                <p role="alert" className="rounded-lg border-2 border-line bg-sun px-4 py-3 font-semibold">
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
            <p role="status" aria-live="polite" className="eyebrow">
                Found {result.total} {result.total === 1 ? "event" : "events"}
                {keyword ? ` for "${keyword}"` : ""}
                {selectedSubcategory
                    ? ` in ${selectedSubcategory.categoryName} / ${selectedSubcategory.name}`
                    : selectedCategory
                        ? ` in ${selectedCategory.name}`
                        : ""}.
            </p>
            {result.total === 0 ? (
                <EmptyState>
                    {keyword || selectedCategory || selectedSubcategory
                        ? "No events match your search. Try another keyword, category, or subcategory."
                        : "No events are available yet. Check back soon."}
                </EmptyState>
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
