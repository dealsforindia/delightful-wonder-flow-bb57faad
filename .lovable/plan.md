# Unlocked: usability and UI

**Goal:** Make it quicker to find a useful tool, inspect it, and open it—on a phone or desktop.

Keep the portrait logo, dark/neon-lime identity, working light mode, all directory content, and existing AI selection safeguards. Improve the actual experience, not add another decorative redesign.

## 1. Search-first home and clearer navigation

- Put a prominent search field directly under the Unlocked title, including on mobile; reduce the tall title/reflection area so categories appear sooner.
- Offer Search, Find tools, and Roadmap as consistent modes rather than different names and arrangements across pages.
- Simplify the top bar, clearly mark the current destination, and keep secondary pages in the menu.
- Give the mobile menu and search panel reliable dismissal, focus return, and accessible labels.

## 2. Browse that reaches the whole directory

**Current gap:** Browse requests only the first 300 matches and offers no way to reach the rest; categories are hidden in a long horizontal strip.

- Add previous/next paging using the existing search service, with result ranges and counts; preserve search, category, sort, and page when sharing or going back.
- Replace the category strip with a searchable category picker and an obvious clear-filter action.
- Keep results readable: tool name, domain, description, and existing badges with an unmistakable external-link affordance. Do not invent labels such as “free” or “open source.”
- Distinguish first loading, updating results, no matches, and failed requests; provide Retry and reset-filter actions where relevant.
- Reduce competing page/list scroll areas on phones while retaining measured rows and efficient rendering.

## 3. AI answers that are easier to act on

- Keep the request box visible and comfortable when the phone keyboard opens; keep Find tools and Roadmap easy to switch.
- Present tool recommendations and roadmap steps consistently, with readable notes and clear open-tool and follow-up actions.
- Make completed/current steps easier to scan without changing the roadmap rules or generating new claims.
- Keep Stop, retry/regenerate, New conversation, memory controls, and Latest reply discoverable; distinguish stopped, failed, and completed answers.
- Preserve restored conversations without restarting unfinished historical requests.

## 4. Wiki reading and visual consistency

- Add a compact “On this page” section picker on mobile and an accessible contents view on desktop, reusing existing headings.
- Improve long-list spacing, heading hierarchy, link contrast, and line length without removing or rewriting wiki content.
- Standardize controls, focus states, borders, and card corners; tone down repeated glow effects and honor reduced-motion preferences.
- Check light mode as carefully as dark mode, especially the title, category accents, links, and selected states.

## Verification

- Test at 320px and 390px phone widths and the current desktop size: no clipped text, overlapping controls, or unwanted horizontal page scrolling.
- Run the full journey: home search → filter → next results page → open a tool → return with the search preserved.
- Test menu/search dismissal, keyboard navigation, wiki section jumps, theme persistence, and loading/error states.
- Test real AI search and roadmap replies, Stop, and reload restoration; explicitly report any provider quota that prevents verification.
- Run existing AI regression checks and inspect fresh preview errors before completion.

## Technical scope

- Use the existing TanStack routes, search service and its limit/offset support; no new database, login, model, or AI server changes.
- Reuse design-system controls and semantic colors from `src/styles.css`; extract small shared search/navigation controls only where needed.
- Keep route-specific metadata, measured list rendering, hydration-safe storage restoration, and shortlist/name validation intact.
- Implement in the order above, prioritizing Home and Browse first.

**Not included:** SEO/category landing pages from the earlier plan, payments, accounts, saved collections, new tool data fields, or model upgrades.
