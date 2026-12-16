# Depot outreach and RTI drafts

Why: the app cannot honestly say which depot runs which route, or the official timings of outstation buses, until an official source says so. Today those links are shown as UNVERIFIED. These drafts are for the project owner to send. Nothing here has been sent.

Before sending, check the current office address, the Public Information Officer (PIO) name, the RTI fee and the online portal on each organisation's official site. Fees and portals differ between Delhi and Uttar Pradesh and change over time.

## 1. Polite email to a depot manager (fastest route, no fee)

Subject: Request for depot route list and helpline confirmation (student/portfolio project)

Dear Depot Manager, [Depot name],

I am a UI/UX designer in Delhi building a free, non-commercial public transport information app (YatraSetu) as a portfolio project. I would like to show commuters accurate information for your depot, and I would be grateful for the following:

1. The list of routes operated from the depot (route number, start and end point).
2. Whether the helpline number we currently show is correct: [number from the app].
3. The depot's correct address and the best contact for passenger queries.
4. For UPSRTC Noida only: the daily departure times for Noida to Aligarh and other outstation routes.

I will show your depot's name and helpline publicly, and I will not publish any staff personal phone numbers. I am happy to share the screens for your review.

Thank you,
[Name], [phone/email]

## 2. RTI application: DTC (Delhi Transport Corporation)

To: The Public Information Officer, Delhi Transport Corporation, [address from the DTC website]

Subject: Information under the Right to Information Act, 2005

1. Please provide the list of bus routes (route number, origin, destination) operated from each of these depots: Kalkaji, Naraina, and Noida (DTC).
2. For each route, the first and last departure time from the depot and the number of buses allotted.
3. The official helpline number and address of each of the three depots.
4. The date from which this allotment is in force, and how often it is revised.

I am a citizen of India. Application fee paid: [mode and receipt number].

[Name], [address], [date]

## 3. RTI application: UPSRTC (Noida region)

To: The Public Information Officer, Uttar Pradesh State Road Transport Corporation, [Noida region office address from the UPSRTC website]

Subject: Information under the Right to Information Act, 2005

1. Please provide the scheduled departure times of all buses from Noida bus depot to Aligarh, with service type (ordinary, AC, Janrath, etc.) and fare.
2. Please provide the list of outstation routes operated from Noida depot.
3. The official passenger helpline and the contact for the Noida depot.

[Name], [address], [date]

## What to do with the answers

- Enter confirmed route allotments into `depot_routes` with the reply's reference number as evidence. This changes the link from UNVERIFIED to confirmed.
- Update helplines in `server/src/seed-data.ts` and mark the source verified by hand (imports never do this).
- Keep the reply letters (scan) for the case-study appendix.
