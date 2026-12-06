import { CATEGORIES } from "./tools-data";

export const BROWSE_PAGE_SIZE = 100;
export const SORTS = [
  { value: "relevance", label: "Relevance" },
  { value: "name", label: "Name" },
  { value: "category", label: "Category" },
] as const;
export type Sort = (typeof SORTS)[number]["value"];
export interface BrowseSearch { q?: string; cat?: string; sort: Sort; page: number }

export function parseBrowseSearch(search: Record<string, unknown>): BrowseSearch {
  const page = Number(search["page"] ?? 1);
  const q = typeof search["q"] === "string" ? search["q"] : "";
  const cat = typeof search["cat"] === "string" && CATEGORIES.some((item) => item === search["cat"]) ? search["cat"] : "";
  const sort = SORTS.find((item) => item.value === search["sort"])?.value ?? "relevance";
  return { ...(q ? { q } : {}), ...(cat ? { cat } : {}), sort,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1 };
}

export function pageOffset(page: number) { return (page - 1) * BROWSE_PAGE_SIZE; }
export function lastPage(total: number) { return Math.max(1, Math.ceil(total / BROWSE_PAGE_SIZE)); }