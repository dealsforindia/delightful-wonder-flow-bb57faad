import { test } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import { lastPage, pageOffset, parseBrowseSearch } from "./browse-state";

test("paging reaches results after the former first-300 cutoff", () => {
  strictEqual(pageOffset(4), 300);
  strictEqual(lastPage(25946), 260);
});
test("shared URLs preserve query, category, sort and page", () => {
  deepStrictEqual(parseBrowseSearch({ q: "resume", cat: "Code", sort: "name", page: "4" }),
    { q: "resume", cat: "Code", sort: "name", page: 4 });
});
test("invalid pages and categories cannot produce broken browse state", () => {
  for (const page of [0, -3, 1.5, "bad", Infinity]) {
    deepStrictEqual(parseBrowseSearch({ page, cat: "not-a-category", sort: "invalid" }), { page: 1, sort: "relevance" });
  }
});