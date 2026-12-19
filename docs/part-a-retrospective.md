# Part A retrospective (Sprint 2)

**Sajra · 19 December 2026**

## Delivered

Visitors can search events by title, combine category and subcategory filters,
and browse ten results per page without losing the search. Event details
include an on-demand map and directions to the meeting point.

Signed-in students can use My Events to find events they created or joined.
Part A also covers reporting events and comments and letting authors edit
or delete their own comments. The interaction tests exercise these features
alongside the team's participation and discussion flows.

## What went well

Using eleven events let us check that filters survive the move to page two.
The My Events scenario follows a student through creating, joining and leaving
events, so it checks whether the lists reflect changes in participation.

## What went wrong and what changed

- The participant finder returned HTTP 500. Joined now checks each event's
  participant link in batches. This works with the existing API, but the
  number of requests grows with the event list.
- The address for Pyrenees Cabin Weekend matched several bus stops. The map
  and directions now use the same coordinates for the meeting point at
  Lleida bus station. Other addresses still use the event's address text.
- Several status messages could appear while a report was being submitted.
  The tests now look for the specific event or comment confirmation.

## Verification

All 20 targeted Part A and event interaction scenarios passed locally
(127 steps). The map marker was also checked in a browser. The frontend
[main workflow](https://github.com/UdL-EPS-SoftArch/vibecheck-web/actions/runs/50504613821)
passed after [PR #15](https://github.com/UdL-EPS-SoftArch/vibecheck-web/pull/15)
merged, including the build, E2E tests and deployment.

## Next steps

- After the production database rollout, verify with two accounts that a
  newly created event and its participants survive a backend restart.
  Check that the ten sample events appear only once.
- Repeat discovery, map and My Events checks on a phone after the redesign.
- Revisit the participant finder with the API team before the event list grows.

## AI use

GitHub Copilot assisted with the initial exploration pages, filters and
tests. OpenAI Codex assisted with pagination, maps, My Events, test debugging,
verification and drafting this retrospective.
