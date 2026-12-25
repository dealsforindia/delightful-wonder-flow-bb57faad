# Unlocked: better AI results

## Goal
When someone describes what they need, the AI should return tools that actually do it, explain each one with facts from the directory, and finish its reply. The look of the site and the daily content refresh stay as they are.

## What is already in place
- Picks are checked against the shortlist and by name, so invented or duplicate tools are rejected.
- A keyword and phrase matcher ranks tools before the AI sees them, and a directory-only fallback answers when the AI service is unavailable.
- 19 automated checks cover these rules.

What has not been measured is how good the answers are across a wide range of real requests. Earlier spot checks showed weak course suggestions for job hunting, short cut-off explanations, and one reply that ended early.

## Steps

### 1. Measure first
- Run about 30 real requests across the main categories (jobs, study, video, audio, images, writing, coding, privacy, phone apps, gaming) in both Find tools and Roadmap.
- Record for each: are the top picks on-topic, is the explanation true to the directory entry, did the reply finish.
- Keep the request list as a repeatable check so later changes can be compared against it.

### 2. Fix what the measurement shows, in this order
- **Shortlist quality.** Where the right tools exist in the directory but never reach the AI, extend the phrase groups and category hints for that kind of request, and stop broad words (video, editor, download) from outranking the specific need.
- **Explanations.** Notes are currently cut at 120 to 160 characters. Lengthen them, end them on a full sentence, and build them only from the tool's own description and badges, with no claims such as "open source" unless the entry says so.
- **Roadmaps.** Each step must use a tool that fits that step's action, not just the overall goal; steps with no fitting tool are dropped instead of padded.
- **Replies that stop early.** Make sure every reply ends with either results plus a short summary, or a clear message and a Retry, never silence.
- **Honest empty answers.** When the directory has nothing suitable, say so and suggest a nearby category instead of returning loose matches.

### 3. Verify
- Re-run the same 30 requests and compare before and after.
- Add an automated check for each rule that changed.
- Try Find tools and Roadmap in the running app on desktop and phone width, including Stop and reload.
- Report any request still weak, and any limit hit on the AI service.

## Technical details
- Files: `src/lib/ai-coverage.ts` (phrase groups, broad-word weighting), `src/lib/ai-tools.server.ts` (`rankTools`, `buildRoadmap`, `swapStep`, note length), `src/lib/ai-selection.ts`, `src/routes/api/ai-chat.ts` (finish handling, step limit), `src/lib/ai-roadmap-fallback.ts`.
- Evaluation list lives beside the existing tests in `src/lib` and runs with `bun test src/lib`; live-model runs go through a script, not the test suite, so tests stay free and fast.
- Model stays `google/gemini-2.5-flash`; no change to rate limits, storage, routes or UI components beyond showing longer notes.
- Keep the AGENTS.md rules: picks validated and deduplicated through `ai-selection`; restored chats never restart old work.

## Not included
- Any redesign of Home, Browse, AI or wiki pages.
- New tool data fields, accounts, payments, or SEO pages.

## Optional ideas
- Try a stronger model for ranking only, if step 1 shows the shortlist is good but the picks are still poor.
- Cache answers for repeated requests to cut AI cost.
