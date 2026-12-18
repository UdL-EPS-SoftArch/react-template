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
        <form action="/events" method="get" className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.65fr)_minmax(12rem,0.8fr)_auto] sm:items-end">
                <div className="space-y-2">
                    <label htmlFor="event-keyword" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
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
                        className="h-11"
                    />
                </div>
                <div className="space-y-2">
                    <label htmlFor="event-category" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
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
                        className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    >
                        <option value="">All categories</option>
                        {categories.map((option) => (
                            <option key={option.uri ?? option.name} value={option.name}>
                                {option.name}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-2">
                    <label htmlFor="event-subcategory" className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        Subcategory
                    </label>
                    <select
                        id="event-subcategory"
                        name="subcategory"
                        value={subcategoryUri}
                        onChange={(event) => setSubcategoryUri(event.target.value)}
                        className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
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
                    <Button type="submit" className="h-11">
                        Search events
                    </Button>
                    {(keyword || category || subcategoryUri) && (
                        <Button variant="outline" className="h-11" asChild>
                            <Link href="/events">Clear filters</Link>
                        </Button>
                    )}
                </div>
            </div>
            <p id="event-search-help" className="text-sm text-zinc-600 dark:text-zinc-400">
                Search matches event titles. You can combine a keyword, category, and subcategory.
            </p>
        </form>
    );
}
