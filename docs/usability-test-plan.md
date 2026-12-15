# Usability test plan (not yet run)

Status: **plan only.** No sessions have been run. Everything below is what to do, not what was found. Findings go in `iteration-log.md`.

## Goals
1. Can people find the earliest bus from a depot to an outstation city and call the depot?
2. Do people understand the four data labels (Live, Scheduled, Unverified, Unavailable), and do they stop trusting a time that is marked Unverified?
3. Does the depot-first idea make sense to commuters who have never thought of a "depot"?
4. Is the app usable in Hindi and in bright sunlight (high-contrast mode)?

## Hypotheses (to disprove)
- H1: Most people will use search, not the Depots tab, to reach a depot.
- H2: People read "Scheduled" as "the bus will come at this time". If so, the label needs plainer words.
- H3: A source-comparison table (Aligarh) increases trust more than a single time with a warning.

## Participants
6 to 8 people, in two groups.
- **Daily or weekly DTC / cluster bus commuters** in Delhi NCR (at least 3). Mix of ages, at least 2 Hindi-first.
- **Occasional intercity travellers** (Noida to Aligarh, Mathura, Agra) (at least 2).
- Include at least 1 person who uses a screen reader or large text, if recruitable.
- Exclude people who work in transport or design.
Recruiting: personal network, bus-stop intercepts with consent, commuter groups. Offer a small thank-you. Record no personal data beyond first name, age band and commute type.

## Method
Moderated, 30 minutes, think-aloud, on the phone prototype (or the web app on a phone). One moderator and one note-taker. Run in the person's preferred language.

## Tasks
| # | Task (read aloud) | Success | Watch for |
|---|---|---|---|
| T1 | "You want to reach Aligarh as early as possible tomorrow. Find the buses from your nearest Noida depot." | Reaches the UPSRTC depot page and finds the times table | Search vs Depots tab; confusion over two Noida depots |
| T2 | "The bus is late. Contact the depot." | Taps a helpline within 1 tap from depot page | Which number they choose; missing central helpline |
| T3 | "Find route 73 and save it so you can find it quickly later." | Route saved and found under Saved | Heart icon discoverability |
| T4 | "What time will the 73 reach Naraina Depot?" | Says it is a scheduled time, not a live arrival | Reading of chips (H2) |
| T5 | "The Noida DTC number looks wrong. Tell us." | Submits a report | Report sheet clarity |
| T6 | "Switch the app to Hindi. Then turn on the sunlight mode." | Both done | Profile discoverability |

## Measures
- Task success (yes, with help, no) and time on task.
- Errors and wrong turns, counted per task.
- Single Ease Question (1 to 7) after each task.
- System Usability Scale after the session.
- Label comprehension: ask each person to explain Live, Scheduled, Unverified, Unavailable in their own words before and after seeing the About page.
- Trust: "Would you leave home based on this time?" (1 to 5) for Scheduled, Unverified and the Aligarh comparison table.

## Script
**Intro (2 min).** "We are testing the app, not you. There are no wrong answers. Please think aloud. You can stop any time. May I take notes? (Recording only with explicit yes.)"
**Warm-up (3 min).** How do you travel today? How do you find bus timings? Have you ever called a depot?
**Tasks (20 min).** Read each task card. Do not explain the interface. If silent for 20 seconds, ask "what are you looking for?". Do not rescue before 90 seconds or a clear dead end.
**Wrap-up (5 min).** SUS, label comprehension, "what would make you use this?", "what would you not trust?".

## Note-taking sheet
Participant ID, group, language, device. Per task: success, time, errors, quotes, severity (0 cosmetic, 1 minor, 2 major, 3 blocker).

## Analysis
Group issues by screen. Rate severity and frequency. Fix every severity 3 and every severity 2 seen by 2 or more people before the next round. Compare label comprehension before and after. Report SUS with the sample size and no percentile claims.

## Ethics and data
Written or verbal consent. No driver or third-party personal data is shown (the prototype contains depot helplines only). Delete raw notes with names after analysis.

## Limits to state in the case study
Small sample, prototype data (not real timetables), no live feed, one city.
