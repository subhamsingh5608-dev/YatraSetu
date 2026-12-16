# Iteration log

Two kinds of entries: **design reviews** (feedback from the designer/owner) and **usability rounds** (real users, none yet).

## Design reviews
| # | What we saw | Change | Why |
|---|---|---|---|
| 1 | Initial system "Chai & Signal": thick ink outlines, hard shadows, mono route boards | Replaced | Owner wanted a modern, clean look |
| 2 | Clean system: soft shadows, Plus Jakarta Sans, green/marigold | Kept palette idea, replaced chrome | Owner liked the colours, wanted a different system |
| 3 | Violet/tangerine palette | Replaced | Owner supplied a reference image instead |
| 4 | "Open Road": white ground, black pill buttons, grey chips, large photo cards, line icons | Current | Matches the reference; photos and icons make the app feel alive |
| 5 | Noida DTC depot listed route 319 as serving the depot | Removed the link | No evidence; proximity is not proof |
| 6 | Importer marked sources "verified" after any import | Verification is now human-only | A sample feed must never look verified |

## Usability rounds
Round 1: not run. Use `usability-test-plan.md`. Record: date, participants, top 5 issues, severity, change made, retest result.

## Review 7: accessibility pass (axe-core)
Found: label/visible-text mismatch (language button, depot cards, home search), low contrast on SCHEDULED chips, heading order (h1 to h3), content outside landmarks.
Changed: blue darkened to #1458BD; one h1 per screen then h2 sections; each screen is a `<main>`; accessible names now contain the visible text; all font sizes in rem; new Profile setting Text size (Normal / Large / Largest) with no horizontal overflow at the largest size.
Guard: an e2e test fails the build on any serious or critical axe violation (home, depots, depot detail, profile, at largest text).
