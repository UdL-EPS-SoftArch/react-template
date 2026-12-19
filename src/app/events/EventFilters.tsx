"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type EventCategoryOption = {
    name: string;
    uri?: string;
};

export type EventSubcategoryOption = {
    uri: string;
    name: string;
    categoryName: string;
};

export default function EventFilters({
    categories,
    subcategories,
    keyword,
    selectedCategory = "",
    selectedSubcategoryUri = "",
}: {
    categories: EventCategoryOption[];
    subcategories: EventSubcategoryOption[];
    keyword: string;
    selectedCategory?: string;
    selectedSubcategoryUri?: string;
}) {
    const [category, setCategory] = useState(selectedCategory);
    const [subcategoryUri, setSubcategoryUri] = useState(selectedSubcategoryUri);
    const availableSubcategories = subcategories.filter(
        (subcategory) => !category || subcategory.categoryName.toLocaleLowerCase() === category.toLocaleLowerCase(),
    );

    return (
        <form action="/events" method="get" className="surface space-y-3 p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)_minmax(12rem,0.8fr)_auto] lg:items-end">
                <div className="grid min-w-0 content-start">
                    <label htmlFor="event-keyword" className="mb-1.5 text-sm font-bold">
                        Keyword (event title)
                    </label>
                    <Input
                        id="event-keyword"
                        type="search"
                        name="keyword"
                        defaultValue={keyword}
                        placeholder="e.g. running"
                        autoComplete="off"
                        aria-describedby="event-search-help"
                    />
                </div>
                <div className="grid min-w-0 content-start">
                    <label htmlFor="event-category" className="mb-1.5 text-sm font-bold">
                        Category
                    </label>
                    <select
                        id="event-category"
                        name="category"
                        value={category}
                        onChange={(event) => {
                            setCategory(event.target.value);
                            setSubcategoryUri("");
                        }}
                        className="field"
                    >
                        <option value="">All categories</option>
                        {categories.map((option) => (
                            <option key={option.uri ?? option.name} value={option.name}>
                                {option.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid min-w-0 content-start">
                    <label htmlFor="event-subcategory" className="mb-1.5 text-sm font-bold">
                        Subcategory
                    </label>
                    <select
                        id="event-subcategory"
                        name="subcategory"
                        value={subcategoryUri}
                        onChange={(event) => setSubcategoryUri(event.target.value)}
                        className="field"
                    >
                        <option value="">All subcategories</option>
                        {availableSubcategories.map((option) => (
                            <option key={option.uri} value={option.uri}>
                                {option.categoryName} / {option.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button type="submit">
                        Search events
                    </Button>
                    {(keyword || category || subcategoryUri) && (
                        <Button variant="outline" className="h-11" asChild>
                            <Link href="/events">Clear filters</Link>
                        </Button>
                    )}
                </div>
            </div>
            <p id="event-search-help" className="text-sm text-muted-foreground">
                Search matches event titles. You can combine a keyword, category, and subcategory.
            </p>
        </form>
    );
}
