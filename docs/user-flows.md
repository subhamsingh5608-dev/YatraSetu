# User flows

Based on the Stitch "Interactive Prototype Architecture" (13 screens, 5 tabs). Diagrams are Mermaid and render on GitHub.

## 1. First launch
```mermaid
flowchart LR
  A[Onboarding: language + promise] --> B{Location?}
  B -- Allow --> C[Home: nearest depots by GPS]
  B -- Skip --> D[Home: pick locality]
  C --> E[Tabs]
  D --> E
```

## 2. Earliest bus to Aligarh (signature flow)
```mermaid
flowchart LR
  H[Home] -->|Popular trip card or search 'Aligarh'| S[Search result: Destination]
  S --> D[Depot: Noida Bus Depot UPSRTC]
  D --> T[Source comparison table]
  D --> R[Route: Noida-Aligarh]
  D -->|Tap number| P((Phone call))
```

## 3. Depot helpline
```mermaid
flowchart LR
  T[Depots tab] --> L[Depot list] --> D[Depot detail]
  D -->|1 tap| C((Call depot))
  D -->|DTC only| H((Call DTC central helpline))
  D --> Rp[Report problem sheet]
```

## 4. Save a route
```mermaid
flowchart LR
  E[Explore: Routes] --> R[Route detail] -->|heart| S[Saved tab] --> U[Remove + Undo toast]
  R --> M[Map view]
  R --> St[Stop detail]
```

## 5. Report a problem
```mermaid
flowchart LR
  X[Depot or stop] --> Sh[Sheet: type + details]
  Sh -->|text required| Sub[Submit] --> Pend[Pending review]
```

## Navigation rules
- Five tabs; each keeps its own stack and scroll position.
- Back always pops one screen; closing a sheet never changes the screen behind it.
- Every screen works without location and without network (saved copy, then bundled sample).
- Data labels appear wherever a time, number or association is shown.
