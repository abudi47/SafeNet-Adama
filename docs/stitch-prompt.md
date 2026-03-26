# Google Stitch — SafeNet Adama Design Prompts

> **Consistency-first approach**: Every prompt includes a **LOCK BLOCK** that forces identical viewport, theme, layout, and tokens. This prevents Stitch from randomly switching between mobile/desktop or dark/light.

---

## HOW TO USE — READ THIS FIRST

### The Consistency Problem & Solution

Stitch has **zero memory** between prompts. Every time you paste a new prompt, it starts fresh. That's why it randomly generates desktop sometimes, mobile sometimes, dark sometimes, light sometimes.

**The fix**: Every prompt below starts with a `⚙️ LOCK` section that hard-codes the exact output format. Copy the FULL prompt including the lock block every time.

### Workflow

1. **Start a NEW Stitch session** (don't reuse old ones)
2. Pick a screen from the list below
3. Copy the **entire prompt** (including the LOCK section at the top)
4. Paste into Stitch → Generate
5. If you want the light mode version of the same screen, use the **[LIGHT]** variant prompt right below it
6. Move to the next screen

### Rules

- **NEVER** skip the LOCK section — it's the consistency anchor
- Generate **ONE screen per prompt** (don't combine screens)
- Always generate the **DARK version first**, then the LIGHT version
- For mobile screens, use the **MOBILE LOCK** variant (390×844)
- If Stitch drifts (wrong viewport, wrong theme), start a fresh session and re-paste

---

## LOCK BLOCKS (Reference — embedded in every prompt below)

### WEB DARK LOCK

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A, no white/light backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #3B82F6 (blue)
  Accent color: #D4A010 (gold)
  Card backgrounds: #111827 with border rgba(255,255,255,0.08)
  Input backgrounds: #1E293B with border rgba(255,255,255,0.1)
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  Destructive: #EF4444 | Success: #10B981 | Warning: #F59E0B | Info: #3B82F6
  Border radius: 12px for cards, 8px for inputs/buttons
  Component library: shadcn/ui (Radix + Tailwind)
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout. NOT mobile. NOT light mode.
```

### WEB LIGHT LOCK

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF, no dark backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #2563EB (blue-600)
  Accent color: #D4A010 (gold)
  Card backgrounds: #FFFFFF with border #E2E8F0 and shadow-sm
  Input backgrounds: #F8FAFC with border #CBD5E1
  Text: headings #0F172A, body #475569, muted #94A3B8
  Destructive: #EF4444 | Success: #10B981 | Warning: #F59E0B | Info: #2563EB
  Border radius: 12px for cards, 8px for inputs/buttons
  Component library: shadcn/ui (Radix + Tailwind)
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout. NOT mobile. NOT dark mode.
```

### MOBILE DARK LOCK

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers
  Primary: #3B82F6 | Accent: #D4A010
  Card bg: #111827, border rgba(255,255,255,0.08)
  Input bg: #1E293B, border rgba(255,255,255,0.1)
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  Touch targets: minimum 48px height
  Bottom navigation bar: 5 tabs with icons
  Component library: shadcn/ui aesthetic (adapted for mobile)
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout. NOT desktop. NOT light mode.
```

### MOBILE LIGHT LOCK

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers
  Primary: #2563EB | Accent: #D4A010
  Card bg: #FFFFFF, border #E2E8F0, shadow-sm
  Input bg: #F8FAFC, border #CBD5E1
  Text: headings #0F172A, body #475569, muted #94A3B8
  Touch targets: minimum 48px height
  Bottom navigation bar: 5 tabs with icons
  Component library: shadcn/ui aesthetic (adapted for mobile)
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout. NOT desktop. NOT dark mode.
```

---

## SCREEN 1 — Landing Page (Public)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A, no white/light backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #3B82F6 (blue)
  Accent color: #D4A010 (gold)
  Card backgrounds: #111827 with border rgba(255,255,255,0.08)
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  Border radius: 12px for cards, 8px for inputs/buttons
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout. NOT mobile. NOT light mode.

---

Design a complete, content-rich public safety landing page for "SafeNet Adama" — Adama City, Ethiopia. Show ALL 7 sections in one scrollable frame with NO large empty gaps. Each section flows directly into the next using alternating dark backgrounds.

SECTION 1 — NAVBAR (h-16, sticky, bg-[#0B0F1A]/85 backdrop-blur-xl border-b border-white/5):
  [LEFT] Gold shield icon + "SafeNet Adama" in white bold 18px
  [CENTER] Nav links in #94A3B8: Home • Report Crime • Track Case • Wanted • Missing • Hotspot Map (active link = white + blue underline)
  [RIGHT] "EN | አማ" toggle, sun/moon icon, red pill "🚨 Emergency 991" with pulsing red dot

SECTION 2 — HERO (height: 480px max, bg gradient #0B0F1A → #0F1629):
  Faint dotted grid pattern overlay (like vercel.com). Faint city wireframe silhouette on the right edge.
  Content centered:
    - Pill badge: "🛡 Adama City Public Safety Portal" (border border-white/20, rounded-full, text-xs #94A3B8)
    - Heading 48px bold: "Report. Track." in #F8FAFC + "Stay Safe." in #3B82F6
    - Paragraph 16px #94A3B8, max-w-xl centered: "Empowering citizens of Adama with a secure digital platform. File complaints, track case progress, view active alerts, and stay informed about safety in your neighborhood."
    - Two buttons: "Report a Crime" (bg-[#3B82F6] text-white px-8 h-12 rounded-lg, shield icon) + "Track My Case" (border border-white/20 text-white px-8 h-12 rounded-lg, search icon)
    - Trust strip 13px #64748B: "🔒 End-to-end encrypted  •  ⏰ 24/7 Available  •  🌍 Bilingual EN/AM"

SECTION 3 — STATS BAR (bg-[#111827], py-6, overlapping hero bottom by 40px with negative margin):
  4 cards in a row, each: bg-[#1E293B] border border-white/8 rounded-xl px-5 py-4, w-full
    Card 1: Green ✓ icon, "Cases Resolved" #94A3B8 12px, "142" white 28px bold JetBrains Mono, "+12%" green badge
    Card 2: Blue shield icon, "Active Officers" #94A3B8, "60" white 28px, "on duty" blue badge
    Card 3: Red alert icon, "Wanted Persons" #94A3B8, "12" white 28px, pulsing red dot
    Card 4: Orange search icon, "Missing Persons" #94A3B8, "5" white 28px, pulsing orange dot

SECTION 4 — MOST WANTED (bg-[#0B0F1A], py-12):
  Header row: "Most Wanted" 24px bold white with red dot prefix • right side: "View All →" #3B82F6 link
  Row of 4 cards (equal width, gap-6):
    Each card: bg-[#111827] rounded-xl overflow-hidden border border-white/8
      Top: Placeholder mugshot image 200px tall, full width. Red "WANTED" pill badge top-right (bg-[#EF4444], white text, shadow-lg)
      Body (p-4):
        Name: "Abebe Kebede" white 16px semibold
        Crime: "ARMED ROBBERY" #EF4444 11px uppercase tracking-wide
        Location: 📍 "Adama, Kebele 03" #64748B 13px
        Date: "Since: Jan 12, 2026" #64748B 12px

SECTION 5 — MISSING PERSONS (bg-[#111827], py-12):
  Amber banner strip: "Have you seen them? If you have any information, call 991 immediately." bg-[#F59E0B]/10 border border-[#F59E0B]/20 text-[#F59E0B]
  Header: "Missing Persons" 24px bold white with orange dot • "View All →"
  4 cards same layout as Most Wanted, but:
    Orange "MISSING" badge (bg-[#F97316]) instead of red
    Show: Name, Age, "Last seen: Kebele 07, Feb 28, 2026", physical description

SECTION 6 — HOTSPOT MAP (bg-[#0B0F1A], py-12):
  Two columns:
    LEFT (45%):
      "Crime Hotspots" 24px bold white + green "LIVE" badge (pulsing green dot, bg-green-500/10 border border-green-500/30 text-green-500, rounded-full)
      Paragraph #94A3B8 16px: "Real-time crime density and reported activity across Adama."
      Legend: 🔴 "High Alert" • 🟡 "Moderate" • 🟢 "Low Risk" (each on its own line with colored dot)
      "Explore Full Map →" #3B82F6 button
    RIGHT (55%):
      Dark map rectangle (bg-[#1E293B] rounded-xl border border-white/8, h-[350px]) showing a stylized dark city map with red/yellow/green overlay zones. Subtle vignette at edges.

SECTION 7 — FOOTER (bg-[#080C15], py-12, border-t border-white/5):
  4-column grid:
    Col 1: Gold shield + "SafeNet Adama", 3 lines description #64748B, red "EMERGENCY 991" button
    Col 2: "Quick Links" #94A3B8 heading → Submit Report, Track Case, Wanted, Missing (white links)
    Col 3: "Resources" → Safety Tips, Legal Rights, Victim Support, Neighborhood Watch
    Col 4: "Contact" → address 📍, phone 📞, email ✉ (all #64748B)
  Bottom bar: "© 2026 SafeNet Adama · Government of Ethiopia" #64748B

CRITICAL: Show ALL 7 sections. NO empty space. Sections use alternating backgrounds (#0B0F1A, #111827, #0B0F1A, #111827...) to separate without whitespace.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF, no dark backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #2563EB (blue-600)
  Accent color: #D4A010 (gold)
  Card backgrounds: #FFFFFF with border #E2E8F0 and shadow-sm
  Text: headings #0F172A, body #475569, muted #94A3B8
  Border radius: 12px for cards, 8px for inputs/buttons
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout. NOT mobile. NOT dark mode.

---

Design the EXACT SAME landing page as the dark version but in LIGHT mode. Same layout, same content, same 7 sections, same spacing. Only colors change.

SECTION 1 — NAVBAR: bg-white/85 backdrop-blur-xl border-b border-slate-200. Logo text #0F172A. Nav links #475569. Active link #2563EB. Emergency 991 stays red.

SECTION 2 — HERO: bg gradient white → #EFF6FF (very faint blue tint). Dotted grid pattern in #E2E8F0. City silhouette in #CBD5E1.
  Pill badge: border-slate-300, text #475569. Heading: "Report. Track." #0F172A + "Stay Safe." #2563EB. Paragraph #475569. Trust strip #94A3B8.
  Buttons: "Report a Crime" bg-[#2563EB] white text. "Track My Case" border-slate-300 text-slate-700.

SECTION 3 — STATS: bg-[#F8FAFC]. Cards: bg-white border-slate-200 shadow-sm. Numbers #0F172A. Labels #475569.

SECTION 4 — MOST WANTED: bg-white. Cards: bg-white border-slate-200 shadow-sm. Names #0F172A. "WANTED" badge stays red. Crime text stays #EF4444.

SECTION 5 — MISSING: bg-[#F8FAFC]. Amber banner: bg-[#FEF3C7] border-[#F59E0B]/30 text-[#92400E]. "MISSING" badge stays orange. Cards: bg-white border-slate-200.

SECTION 6 — MAP: bg-white. Map uses light tiles (CartoDB Positron). Text left column: headings #0F172A, body #475569. "LIVE" badge stays green.

SECTION 7 — FOOTER: bg-[#F8FAFC] border-t border-slate-200. Headings #475569. Links #0F172A. Muted text #94A3B8. Emergency button stays red.

CRITICAL: Exact same layout and content density as dark version. All 7 sections visible. No empty space.
```

---

## SCREEN 2 — Report Crime: Step 1 (Your Info)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A, no white/light backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #3B82F6 (blue)
  Card backgrounds: #111827 with border rgba(255,255,255,0.08)
  Input backgrounds: #1E293B with border rgba(255,255,255,0.1)
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design Step 1 of a 3-step crime reporting form. Centered layout, max-width 640px.

NAVBAR: Same as landing page — gold shield + "SafeNet Adama", nav links, emergency badge. Add "← Back to Home" far left.

STEP INDICATOR (horizontal, centered, 48px below navbar):
  Step 1: blue circle "1" with blue glow ring, "Your Info" blue text — ACTIVE
  ── solid blue line ──
  Step 2: gray circle "2", "Incident Details" #64748B — INACTIVE
  ── dashed gray line ──
  Step 3: gray circle "3", "Review & Submit" #64748B — INACTIVE

FORM CARD (bg-[#111827] rounded-xl border border-white/8 p-8, centered):
  Heading: "Report a Crime" #F8FAFC 24px semibold
  Subtext: "Step 1 — Verify your identity" #94A3B8 14px

  Field 1 — "National ID (Fayda Number)":
    Label #94A3B8 14px. Input: bg-[#1E293B] border-white/10 rounded-lg h-12, placeholder "Enter your Fayda ID" #64748B. Right side: "Scan QR" icon button (camera icon, #3B82F6).

  VERIFIED CARD (below ID field):
    bg-[#0B3D2E] border border-green-500/30 rounded-lg p-3. Left: green ✓ circle. "Abebe Tesfaye" white bold + "Verified via Fayda" #10B981 12px.

  Field 2 — "Phone Number":
    Same input style. Left prefix badge: "+251" in bg-[#334155] rounded-l-lg. Placeholder "9XX XXX XXXX".

  Field 3 — "Email Address (Optional)":
    Same input. Placeholder "your@email.com". Helper: "We'll send case updates to this email" #64748B 12px.

  BUTTON (right-aligned): "Continue →" bg-[#3B82F6] text-white h-11 px-8 rounded-lg.

Below card: "🔒 Your information is encrypted and only shared with assigned officers" #64748B 13px centered.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF, no dark backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #2563EB (blue-600)
  Card backgrounds: #FFFFFF with border #E2E8F0 and shadow-sm
  Input backgrounds: #F8FAFC with border #CBD5E1
  Text: headings #0F172A, body #475569, muted #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

EXACT same layout as the dark Step 1 form. Only colors change:
  Page bg: #FFFFFF. Navbar: white bg, border-b border-slate-200, dark text.
  Step indicator: blue active, slate-300 inactive circles, slate-200 lines.
  Form card: bg-white border-slate-200 shadow-sm. Headings #0F172A. Labels #475569.
  Inputs: bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] placeholder-[#94A3B8].
  Phone prefix: bg-[#F1F5F9]. Verified card: bg-[#F0FDF4] border-[#BBF7D0] text-[#166534].
  Button: bg-[#2563EB] white text.
  Everything else: same layout, same sizes, same spacing.
```

---

## SCREEN 3 — Report Crime: Step 2 (Incident Details)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A, no white/light backgrounds anywhere
  Font: "Inter" for text, "JetBrains Mono" for IDs/numbers/code
  Primary color: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design Step 2 of crime reporting form: "Incident Details". Same page layout as Step 1 — centered 640px, same navbar.

STEP INDICATOR:
  Step 1: green ✓ circle, "Your Info" green text — COMPLETED. Solid green line →
  Step 2: blue circle "2" with glow, "Incident Details" blue — ACTIVE. Dashed gray line →
  Step 3: gray circle "3", gray text — INACTIVE.

FORM CARD (bg-[#111827] rounded-xl border border-white/8 p-8):
  Heading: "Incident Details" #F8FAFC 24px. Sub: "Step 2 — Describe what happened" #94A3B8.

  Field 1 — "Crime Type" (Select dropdown):
    Show the dropdown OPEN: trigger shows "🔪 Assault" selected. Popover below: bg-[#1E293B] rounded-lg shadow-2xl border border-white/10, options:
      🔪 Assault | 🏠 Burglary | 💰 Theft / Robbery | 🚗 Vehicle Theft | 💊 Drug-Related | 🔫 Weapons | 📵 Cybercrime | ⚡ Other
    Hover option: bg-[#3B82F6]/10.

  Field 2 — "Date of Incident": Input showing "March 12, 2026" with calendar icon. Show calendar popover peeking (dark theme, current date blue).

  Field 3 — "Time": Two side-by-side selects (Hour : Minute) + AM/PM toggle.

  Field 4 — "Location": Input with 📍 icon, value "Kebele 03, near Merkato area". Below: mini dark map (h-[200px] rounded-lg) with blue pin. "📍 Use my location" #3B82F6 link.

  Field 5 — "Description": Textarea h-32, bg-[#1E293B], filled with sample text. Bottom-right: "142/500" #64748B. Bottom-left: "Min 20 characters" #64748B.

  Field 6 — "Upload Evidence (Optional)": Dashed border zone (border-dashed border-white/20 rounded-lg h-24). Cloud icon #64748B, "Drag & drop or browse" #3B82F6. Below: 2 small thumbnail cards (image + "X" + filename + size).

  BUTTONS: Left "← Back" ghost (border-white/20 text-white), Right "Continue →" blue filled.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Primary: #2563EB | Card bg: white, border #E2E8F0 | Input bg: #F8FAFC, border #CBD5E1
  Text: headings #0F172A, body #475569, muted #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

EXACT same layout as dark Step 2. Only colors change:
  Page bg white. Card bg white border-slate-200 shadow-sm. Inputs bg-[#F8FAFC] border-[#CBD5E1].
  Dropdown popover: bg-white border-slate-200 shadow-lg. Hover: bg-[#2563EB]/5.
  Map: light tiles (CartoDB Positron). Upload zone: border-dashed border-slate-300.
  Thumbnails: bg-[#F8FAFC] border-slate-200.
  Back button: border-slate-300 text-slate-700. Continue: bg-[#2563EB] white.
  Everything else: same layout, spacing, sizes.
```

---

## SCREEN 4 — Report Crime: Success State

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Text: headings #F8FAFC, body #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design the success confirmation screen after crime report submission. Same navbar.

Centered vertically in viewport (below navbar):

  Large green circle (80px) with white ✓ checkmark — subtle green glow shadow around it.

  "Report Submitted Successfully!" #F8FAFC 28px bold (16px below circle)
  "Your report has been received and will be reviewed within 24 hours." #94A3B8 16px

  Case number card (bg-[#111827] rounded-xl border border-white/8 p-6, max-w-md centered):
    "Your Case Reference Number" #94A3B8 13px
    "FIR-2026-0042" #F8FAFC 32px JetBrains Mono bold tracking-wider
    Clipboard copy icon button to the right of the number (#64748B, hover #3B82F6)
    "⚠️ Save this number — you'll need it to track your case" #F59E0B 13px

  Two buttons centered:
    "Track My Case" bg-[#3B82F6] white (search icon)
    "Download Receipt" border-white/20 text-white (download icon)

  "Confirmation sent to +251 9XX XXX XX12" #64748B 13px
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Primary: #2563EB | Card bg: white, border #E2E8F0 | Text: headings #0F172A, body #475569
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

EXACT same success screen layout in light mode:
  Page bg white. Green circle + checkmark stays green. Heading #0F172A. Body #475569.
  Card: bg-[#F8FAFC] border-slate-200. Number #0F172A JetBrains Mono. Warning text stays amber.
  "Track" button: bg-[#2563EB] white. "Download" button: border-slate-300 text-slate-700.
```

---

## SCREEN 5 — Track My Case

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design a case tracking page. Same navbar as landing page.

TOP SECTION (centered, pt-16):
  "Track Your Case" #F8FAFC 32px bold
  "Enter your case number to check the current status" #94A3B8 16px
  Large search input (max-w-lg, h-14): bg-[#1E293B] border-white/10 rounded-xl, placeholder "FIR-2026-XXXX" in JetBrains Mono #64748B, search icon left.
  "Track" button right of input: bg-[#3B82F6] h-14 px-8 rounded-xl.

RESULT CARD (below, max-w-2xl centered, animated slide-down):
  Card header (bg-[#111827] rounded-t-xl border border-white/8 p-5):
    Left: "FIR-2026-0042" JetBrains Mono #F8FAFC 18px. Crime type badge (bg-[#3B82F6]/15 text-[#3B82F6] rounded-full px-3). 
    Right: Status badge large (bg-[#3B82F6]/15 text-[#3B82F6] "INVESTIGATING" with pulsing blue dot).

  Card body (bg-[#0F172A] rounded-b-xl border-x border-b border-white/8 p-6):
    Vertical timeline (left-aligned, connecting line):
      ✅ "Reported" — "March 13, 2026, 09:15 AM" — green circle + green line down
      ✅ "Under Review" — "March 13, 2026, 10:30 AM" — green
      ✅ "FIR Created" — "March 13, 2026, 11:00 AM" — green
      ✅ "Assigned to Investigation" — "March 14, 2026, 08:00 AM" — green
      🔵 "Under Investigation" — "March 14, 2026, 14:30 PM" — blue circle with ring animation, CURRENT, blue line stops here
      ⚪ "Pending Review" — gray circle + dashed gray line — FUTURE, muted
      ⚪ "Closed" — gray — FUTURE

    Each step: colored circle (16px) + label #F8FAFC 15px + timestamp #64748B 13px on a second line.

  Bottom: "Last updated: 2 hours ago" #64748B. "For security, detailed info is only available to authorized personnel." #64748B italic.

NOT FOUND STATE (alternative): Card with ❌ icon, "Case not found" #F8FAFC, "Double-check your case number and try again" #94A3B8, "Need help? Call 991" link.
```

### [LIGHT]

```
  ⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
    Canvas: 1440 × 900px (desktop web)
    Theme: LIGHT mode ONLY — background #FFFFFF
    Primary: #2563EB | Card bg: white | Input bg: #F8FAFC
    Text: headings #0F172A, body #475569, muted #94A3B8
    ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

  ---

  Same Track My Case layout in light mode:
    Input: bg-[#F8FAFC] border-[#CBD5E1]. Button: bg-[#2563EB].
    Card header: bg-white border-slate-200. Card body: bg-[#F8FAFC] border-slate-200.
    Timeline: green circles stay green, blue stays blue, future steps slate-300.
    Timeline line: completed=green, current=blue, future=dashed slate-200.
    Text: #0F172A headings, #475569 body, #94A3B8 timestamps.
    Badges: bg-[#2563EB]/10 text-[#2563EB]. Same layout and spacing.
```

---

## SCREEN 6 — Wanted Persons

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design a public wanted persons directory. Same navbar.

RED ALERT BANNER (full width, bg-[#EF4444]/10 border border-[#EF4444]/20 py-3 text-center):
  "⚠️ If you recognize anyone, contact 991 immediately. Do not approach." #EF4444 14px.

TOOLBAR (py-4):
  Left: "Wanted Persons" #F8FAFC 28px bold + red badge "(12)"
  Right: Search input (bg-[#1E293B] w-64) + Crime Type select dropdown.

GRID (3 columns, gap-6, px-16):
  Each card (bg-[#111827] rounded-xl border border-white/8, hover: ring-2 ring-[#EF4444]/40):
    Image: Grayscale mugshot placeholder 220px tall, full width. Red "WANTED" pill badge top-right corner (bg-[#EF4444] text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg shadow-red-500/30).
    Body (p-4):
      Name: "Abebe Kebede" #F8FAFC 16px semibold
      Crime: "ARMED ROBBERY" #EF4444 11px uppercase tracking-widest
      Physical: "175cm, scar on left cheek" #64748B 13px
      Location: "📍 Last seen: Kebele 05" #94A3B8 13px
      Date: "Published: March 10, 2026" #64748B 12px

Show 6 cards (2 rows × 3 columns) to fill the page.

PAGINATION (bottom center): Page numbers 1 2 3 ... 5, styled: active page bg-[#3B82F6] rounded, others #94A3B8.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Primary: #2563EB | Card bg: white | Input bg: #F8FAFC
  Text: headings #0F172A, body #475569, muted #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same Wanted Persons layout in light mode:
  Banner: bg-[#FEF2F2] border-[#EF4444]/20 text-[#991B1B]. "WANTED" badge stays red.
  Cards: bg-white border-slate-200 shadow-sm, hover ring-[#EF4444]/30.
  Names: #0F172A. Crime text stays #EF4444. Muted text #94A3B8.
  Input: bg-[#F8FAFC] border-[#CBD5E1]. Same grid, same spacing.
```

---

## SCREEN 7 — Missing Persons

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Same layout as Wanted Persons but for MISSING persons:
  Banner: bg-[#F97316]/10 border-[#F97316]/20, "Help bring them home. If you have any information, call 991." text-[#F97316].
  Heading: "Missing Persons" + orange badge "(5)".
  Cards: same grid 3-col. Orange "MISSING" badge (bg-[#F97316]) instead of red "WANTED". Hover: ring-[#F97316]/40.
  Card content: Name, Age ("Age: 24"), "Last seen: Kebele 07, Feb 28, 2026", physical description. No crime type.
  6 cards shown. Same pagination.
```

### [LIGHT]

```
  ⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
    Canvas: 1440 × 900px (desktop web)
    Theme: LIGHT mode ONLY — background #FFFFFF
    ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

  ---

  Same Missing Persons in light mode:
    Banner: bg-[#FFF7ED] border-[#F97316]/20 text-[#9A3412]. Badge stays orange.
    Cards: bg-white border-slate-200 shadow-sm. Names #0F172A. Muted #94A3B8.
```

---

## SCREEN 8 — Public Hotspot Map

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827
  Text: headings #F8FAFC, body #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Full-viewport crime hotspot map. No page padding — map fills entire screen below navbar.

NAVBAR: Same as landing page (sticky, 64px).

FULL-BLEED MAP (fills remaining viewport): Dark tile layer (CartoDB dark_all style). Shows colored semi-transparent zone overlays:
  Red (#EF4444 at 30% opacity) = high risk areas
  Yellow (#F59E0B at 25%) = moderate
  Green (#10B981 at 20%) = low risk
  Zones have soft edges / blur.

LEFT FLOATING PANEL (w-[340px], bg-[#111827]/90 backdrop-blur-xl rounded-xl border border-white/8 shadow-2xl, positioned top-left with 16px margin):
  "Crime Hotspots" #F8FAFC 20px bold + green "LIVE" badge (pulsing green dot, bg-[#10B981]/10 border border-[#10B981]/30 text-[#10B981] text-xs rounded-full px-2)
  Description #94A3B8 13px: "Real-time crime density across Adama city."
  Separator line border-white/5
  Legend:
    🔴 "High Alert Areas" #EF4444
    🟡 "Moderate Monitoring" #F59E0B
    🟢 "Low Risk Zones" #10B981
  Separator
  Filter: "Crime Type" select (bg-[#1E293B]) — All, Theft, Assault, Burglary
  Filter: "Time Period" select — All Day, Morning, Afternoon, Night
  "Data updated: 2 min ago" #64748B 12px
  "Export Analysis" button outline

TOP-RIGHT: Map zoom controls (+ / −) and fullscreen icon, styled dark.

The map should feel immersive — full-bleed, dark, like a military operations display.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same hotspot map in light mode:
  Map tiles: CartoDB Positron (light) or OpenStreetMap light. Same colored zones (red/yellow/green overlays).
  Floating panel: bg-white/90 backdrop-blur-xl border-slate-200 shadow-xl. Headings #0F172A. Body #475569.
  Selects: bg-[#F8FAFC] border-[#CBD5E1]. "LIVE" badge stays green.
  Zoom controls: light styled. Same layout.
```

---

## SCREEN 9 — Login

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Accent: #D4A010 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design a premium split-screen login page. Full viewport, no navbar.

LEFT HALF (55%, bg gradient #0B0F1A → #0F172A):
  Faint animated grid/dot pattern. Center:
    Large gold shield icon (64px) with subtle glow
    "SafeNet Adama" #F8FAFC 36px bold
    "Urban Police Integrated Information System" #94A3B8 16px
    "Adama City Police Department" #64748B 14px
  Bottom-left: "© 2026 Adama City Police" #64748B 12px

RIGHT HALF (45%, bg-[#111827] border-l border-white/5):
  Centered form (max-w-sm, p-8):
    "Welcome back" #F8FAFC 28px bold
    "Sign in to your account" #94A3B8 14px
    
    Input: "Badge Number" — bg-[#1E293B] border-white/10, badge icon left, placeholder "POL-XXXX" JetBrains Mono
    Input: "Password" — same style, lock icon left, eye toggle right
    Row: Checkbox "Remember me" #94A3B8 + "Forgot password?" #3B82F6 link right-aligned
    Button: "Sign In" full-width bg-[#3B82F6] h-12 rounded-lg
    
    Separator line with "or"
    "🔒 All sessions are monitored and logged" #64748B 12px centered
    "Authorized personnel only" #EF4444 12px centered
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Primary: #2563EB | Card bg: white | Input bg: #F8FAFC
  Text: headings #0F172A, body #475569, muted #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same split login in light mode:
  Left half: bg gradient #1E3A5F → #2563EB (navy to blue). Shield icon white/gold. Text white. Grid pattern in white/10.
  Right half: bg-white. Headings #0F172A. Inputs bg-[#F8FAFC] border-[#CBD5E1]. Button bg-[#2563EB].
  "Authorized personnel only" stays red. Same layout.
```

---

## SCREEN 10 — CSO Dashboard

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design a Customer Service Officer (CSO) dashboard with left sidebar layout.

SIDEBAR (w-[240px], bg-[#111827] border-r border-white/5, full height):
  Top: Gold shield + "SafeNet" #F8FAFC bold
  User: Avatar circle + "Meron Tadesse" white 14px + "CSO" violet badge (bg-violet-500/15 text-violet-400) + "Adama Central" #64748B 12px
  Separator
  Nav items (py-2 px-3 rounded-lg):
    "Dashboard" — ACTIVE: bg-[#3B82F6]/10 text-[#3B82F6] border-l-2 border-[#3B82F6]
    "Pending Reports" — #94A3B8 + red dot badge "12"
    "My FIRs" — #94A3B8
    "Search Cases" — #94A3B8
  Bottom: Theme toggle (sun/moon), "Logout" #EF4444

TOP BAR (h-14, bg-[#0B0F1A] border-b border-white/5):
  Left: Breadcrumb "Dashboard" #F8FAFC
  Center: Search bar (⌘K style, bg-[#1E293B] rounded-lg w-80, "Search cases, reports..." #64748B)
  Right: Bell icon (red dot) + Avatar dropdown

CONTENT (p-6):
  Row 1 — 4 stat cards (gap-4):
    "Pending Reports" — 12 amber #F59E0B, warning triangle icon, bg-[#111827]
    "Reviewed Today" — 8 blue, document icon
    "FIRs Created" — 6 green, file-check icon
    "Rejected" — 2 red, x-circle icon
    Each card: bg-[#111827] border border-white/8 rounded-xl p-4. Icon in colored circle top-left. Number 28px bold. Label #94A3B8 13px. Subtle sparkline.

  Row 2 — "Pending Citizen Reports" DataTable (bg-[#111827] rounded-xl border border-white/8):
    Toolbar: Search input + Priority filter select + Date range
    Table headers: #94A3B8 text-xs uppercase tracking-wider. Border-b border-white/5.
    Columns: Tracking ID (JetBrains Mono #3B82F6), Reporter, Crime Type (badge), Date, Priority (High=red badge, Medium=amber, Low=green), Actions
    Actions: "Review" #3B82F6 button
    Rows: hover bg-white/3, border-b border-white/3
    Pagination bottom: showing "1-10 of 24"

Show 6-8 data rows to fill the table.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  Primary: #2563EB | Card bg: white | Input bg: #F8FAFC
  Text: headings #0F172A, body #475569, muted #94A3B8
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same CSO dashboard in light:
  Sidebar: bg-white border-r border-slate-200. Active nav: bg-[#2563EB]/5 text-[#2563EB] border-l-2 border-[#2563EB]. Inactive: #475569.
  Top bar: bg-white border-b border-slate-200. Search: bg-[#F8FAFC] border-[#CBD5E1].
  Stat cards: bg-white border-slate-200 shadow-sm. Numbers #0F172A.
  Table: bg-white border-slate-200. Headers #475569. Rows hover bg-slate-50. Row borders border-slate-100.
  Badges keep their colors. Same data, same layout.
```

---

## SCREEN 11 — CSO Report Review (Sheet Drawer)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Show the CSO dashboard from Screen 10 in the background (dimmed with overlay), with a RIGHT-SIDE SHEET DRAWER (600px wide, bg-[#111827] border-l border-white/8 shadow-2xl) slid in.

SHEET HEADER (border-b border-white/5 p-4):
  "Review Report #TRK-2026-0089" #F8FAFC 18px bold + Close X button right.

SHEET CONTENT (scrollable, p-5 space-y-5):
  Section 1 — "Reporter Information" card (bg-[#0F172A] rounded-lg p-4 border border-white/5):
    Name: "Abebe Tesfaye" #F8FAFC. Phone: "+251 911 234 567" #94A3B8. 
    National ID: "FYD-XXXX-XX89" (masked) #94A3B8. Green "✓ Verified" badge.

  Section 2 — "Incident Details" card (same style):
    Crime type: blue badge "Theft". Date: "March 12, 2026". Time: "20:30".
    Location: "Kebele 03, Merkato area" + mini dark map (h-32).
    Description: paragraph text #94A3B8.

  Section 3 — "Attachments" (2 photo thumbnails in grid, click-to-enlarge).

  Section 4 — "CSO Actions" card (bg-[#0F172A] border border-[#3B82F6]/20 rounded-lg p-4, prominent):
    Select: "Priority" — Low/Medium/High/Critical dropdown
    Textarea: "CSO Notes" (bg-[#1E293B])
    Buttons: "Create FIR" bg-[#10B981] text-white + "Reject" border-[#EF4444] text-[#EF4444]
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same sheet drawer in light mode over light CSO dashboard:
  Sheet: bg-white border-l border-slate-200 shadow-2xl. Sections: bg-[#F8FAFC] border-slate-200.
  Inputs: bg-[#F8FAFC] border-[#CBD5E1]. Map: light tiles. Same layout.
```

---

## SCREEN 12 — Admin Dashboard

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Design the Admin overview dashboard. Dense, information-rich.

SIDEBAR (w-[240px], bg-[#111827] border-r border-white/5):
  Shield + "SafeNet". User: "Admin Dawit" + purple "Admin" badge + "HQ".
  Nav: Dashboard (active), All Cases, Assign Cases, Users, Stations, Wanted/Missing, Reports, Audit Logs.
  Same active style as CSO sidebar.

TOP BAR: Breadcrumb "Admin › Dashboard", ⌘K search, bell, avatar.

CONTENT (p-6 space-y-6):
  Row 1 — 6 stat cards (grid-cols-3, gap-4):
    "Total Cases" 142 (blue gradient card bg-gradient-to-r from-[#3B82F6]/10 to-[#3B82F6]/5, blue icon)
    "Open" 45 (amber)
    "Investigating" 38 (blue)
    "Closed This Month" 52 (green, "+18%" green badge)
    "Active Officers" 60 (blue)
    "Pending Assignment" 7 (red, pulsing red dot)
    Each: bg-[#111827] border border-white/8 rounded-xl p-4. Colored icon in circle. Number 24px bold white. Label #94A3B8.

  Row 2 — Two charts side by side (gap-6):
    LEFT: "Cases — Last 6 Months" AreaChart. Dark grid lines. Two datasets: opened (blue line, blue/5 fill below) and closed (green line, green/5 fill). Custom tooltip bg-[#1E293B]. X-axis months. Y-axis numbers.
    RIGHT: "Cases by Crime Type" DonutChart. Segments: Theft blue, Assault red, Burglary amber, Vehicle green, Other gray. Center: "142 Total" white. Legend below.
    Both charts: bg-[#111827] rounded-xl border border-white/8 p-4.

  Row 3 — "Pending Assignment" table (bg-[#111827] rounded-xl):
    Amber left border highlight on each row. Columns: Case#, Crime badge, Priority badge, Station, Date, "Assign →" blue button.
    5 rows shown.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same Admin dashboard in light:
  Sidebar: bg-white border-r border-slate-200. Stat cards: bg-white border-slate-200 shadow-sm. Numbers #0F172A.
  Charts: bg-white border-slate-200. Grid lines slate-100. Tooltip bg-white shadow-lg.
  Table: bg-white border-slate-200. Rows hover bg-slate-50. Same data, same layout.
```

---

## SCREEN 13 — Admin Case Assignment (Dialog)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Show Admin dashboard (dimmed) with a centered DIALOG modal (max-w-lg, bg-[#111827] rounded-xl border border-white/8 shadow-2xl).

DIALOG:
  Header: "Assign Case FIR-2026-0042" #F8FAFC 18px + close X
  Case summary strip: Crime "Theft" blue badge + Priority "High" red badge + "Kebele 03" + "March 12, 2026" — all on one line, #94A3B8 13px.

  "Select Investigators" — Command search input (bg-[#1E293B]). Dropdown showing 4 officers:
    Each row: Avatar (32px circle) + "Inv. Sara Bekele" #F8FAFC + "POL-042" JetBrains Mono #64748B + "Investigator" teal badge + "(3 cases)" #64748B
    2 already selected → shown as removable pill tags above the input (blue bg, white text, X button)

  "Station" select: "Adama Central" selected.
  "Assignment Notes" textarea (bg-[#1E293B]).

  Footer: "Cancel" ghost button + "Assign Case" bg-[#3B82F6] button.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same dialog in light: bg-white border-slate-200 shadow-2xl. Command search bg-[#F8FAFC]. Tags bg-[#2563EB]/10 text-[#2563EB]. Same content.
```

---

## SCREEN 14 — User Management

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Admin user management page. Same sidebar + top bar.

TOP: "User Management" #F8FAFC 24px bold + "Add User" button (bg-[#3B82F6] + icon).

TOOLBAR: Search input + Role select (All, Admin, Commander, Investigator, CSO, Officer) + Station select + Status select — inline row.

DATATABLE (bg-[#111827] rounded-xl border border-white/8):
  Columns: Avatar+Name (#F8FAFC), Badge# (JetBrains Mono #3B82F6), Role (colored badges: admin=purple, commander=blue, investigator=teal, cso=green, officer=amber), Station, Status (active=green dot + "Active", suspended=red, inactive=gray), Last Login ("2h ago" #64748B), Actions (⋯ dropdown)
  Actions dropdown: Edit, Suspend, Reset Password, Deactivate.
  8 rows of sample data. Hover bg-white/3. Pagination.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same user management in light: bg-white, border-slate-200, shadow-sm. Names #0F172A. Table rows hover bg-slate-50. Role badges keep colors. Same layout.
```

---

## SCREEN 15 — Station Management

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Station management as card grid. Same sidebar + top bar.

TOP: "Police Stations" #F8FAFC 24px + "Add Station" button.

GRID (2 columns, gap-6):
  Each station card (bg-[#111827] rounded-xl border border-white/8 p-5):
    Header: "ADA-01" JetBrains Mono #64748B + ⋯ menu right
    "Adama Central Police Station" #F8FAFC 18px semibold
    Stats grid (2×2): District: "Adama City" | Officers: "24" blue badge | Phone: "+251..." | Cases: "38 active"
    Mini dark map (h-24 rounded-lg) with station pin marker
    Footer: "View Officers" ghost button + "Edit" ghost button

Show 4 cards (2×2 grid).
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same station cards in light: bg-white border-slate-200 shadow-sm. Map: light tiles. Headings #0F172A. Same layout.
```

---

## SCREEN 16 — Wanted/Missing Registry Management

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Wanted/Missing registry management. Same sidebar + top bar.

TABS: "Wanted (12)" | "Missing (5)" — shadcn Tabs, active tab has blue underline. "Add to Registry" button right.

TABLE (bg-[#111827] rounded-xl):
  Columns: Photo (40px avatar), Name, Status (red "WANTED" / orange "MISSING" badge), Crime/Reason, Date Published, Actions (⋯: Edit, Update, Remove)
  8 rows sample data.

"Add to Registry" opens a DIALOG: National ID search input (Command autocomplete from criminal_records), auto-fill name+photo, Type select (Wanted/Missing), Linked Case search, Reason textarea, Upload photo. Warning: "⚠ This entry will be publicly visible." "Publish" amber button.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same registry in light: bg-white border-slate-200. Tabs underline stays blue. Badges keep colors. Same layout.
```

---

## SCREEN 17 — Investigator Dashboard

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Investigator dashboard. Sidebar: Dashboard, My Cases, Criminal Records, Evidence, Linked Cases.

CONTENT:
  Welcome: "Welcome back, Inv. Sara" #F8FAFC 20px + "March 13, 2026" #94A3B8.

  4 stat cards: Active Cases 5 (blue), Evidence Items 23 (amber), Pending Reviews 2 (violet), Closed This Year 12 (green).

  Filter tabs: All | Investigating | Under Review | Assigned — shadcn Tabs.

  "My Active Cases" — 3 cards per row (bg-[#111827] rounded-xl border border-white/8 p-4):
    Each card: Case# JetBrains Mono #3B82F6 top-left, Priority badge top-right (red/amber/green).
    Crime type badge. Status badge with colored dot.
    "Last activity: 2h ago" #64748B. Progress bar (thin, blue fill, bg-[#1E293B] track).
    "3 evidence • 1 suspect • 2 witnesses" #64748B 12px.
    Hover: ring-1 ring-[#3B82F6]/30.

  Show 6 case cards (2 rows × 3).
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same investigator dashboard in light: cards bg-white border-slate-200 shadow-sm. Progress bar track bg-slate-100. Same layout.
```

---

## SCREEN 18 — Case Detail (Tabbed) — THE MOST IMPORTANT SCREEN

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Comprehensive case detail page. Same investigator sidebar.

CASE HEADER (bg-[#111827] rounded-xl border border-white/8 p-5, full width):
  Left: "FIR-2026-0042" JetBrains Mono #F8FAFC 20px. "Theft / Robbery" blue badge. "HIGH" red badge.
  Center: Status "INVESTIGATING" badge (bg-[#3B82F6]/15 text-[#3B82F6] px-4 py-1 rounded-full, with pulsing blue dot). "Adama Central" #94A3B8.
  Right: "Reported: Mar 12, 2026" #64748B. "Assigned: 2 officers" + 2 overlapping avatar circles. "Update Status" dropdown + "Add Note" ghost button.

TABS below: Overview | Evidence (4) | Suspects (1) | Persons (2) | Notes (8) | Timeline
  Active tab: blue underline. Badge counts in #94A3B8 next to each tab name.

TAB — Overview (shown):
  Two columns:
    LEFT (60%):
      "Description" card (bg-[#111827] p-4 rounded-lg): Long paragraph text #94A3B8.
      "Location" card: "Kebele 03, Merkato area" + dark map (h-48) with marker.
      "Reporter" card: Name (partially masked), phone, verified badge.
    RIGHT (40%):
      "Assigned Officers" card: 2 rows, each Avatar + Name + Role badge + Badge#.
      "Quick Stats" card: Evidence: 4, Suspects: 1, Witnesses: 2, Notes: 8 — grid of mini stats.
      "Related Cases" card: 1 linked case card (Case# + crime + status badge), "View →".

Dense, no wasted space. Every card is bg-[#111827] rounded-lg border border-white/5 p-4.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same case detail in light: All cards bg-white border-slate-200 shadow-sm. Map light tiles. Text #0F172A headings, #475569 body. Tabs underline blue. Same dense layout.
```

---

## SCREEN 19 — Criminal Records Search

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Criminal records search. Same investigator sidebar.

TOP: Large search bar (⌘K style, h-14 bg-[#1E293B] rounded-xl border border-white/10, w-full max-w-2xl centered): "Search by name or National ID..." #64748B. Search icon left + "⌘K" hint badge right.
Inline filters: Wanted Status select + Crime Type select.

RESULTS (2 columns, gap-6):
  Each card (bg-[#111827] rounded-xl border border-white/8, hover ring-1):
    Left: Grayscale mugshot 100px tall (rounded-lg).
    Right: Name #F8FAFC 16px bold. "FYD-XXXX-XX34" masked JetBrains Mono #64748B. 
    Wanted status badge (WANTED red / CLEAR green / MISSING orange) — large prominent.
    "3 prior offenses" #94A3B8. "2 linked cases" #94A3B8. "View Full Record →" #3B82F6.
    Card border-l-4 colored by status: red for wanted, orange missing, green clear.

Show 4 result cards. Below: "Showing 4 of 12 results" + pagination.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same criminal records in light: cards bg-white border-slate-200 shadow-sm. Search bg-[#F8FAFC] border-[#CBD5E1]. Same colored borders and badges.
```

---

## SCREEN 20 — Commander Dashboard (War Room)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  Text: headings #F8FAFC, body #94A3B8, muted #64748B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Commander strategic overview. This should feel like a WAR ROOM — dense, data-heavy, operational.

SIDEBAR: Command Overview (active), City Analytics, Hotspot Map, Active Patrols, Broadcast Alert, Reports, All Cases.
  User: "Cmd. Ibrahim" + blue "Commander" badge.

CONTENT (p-4 space-y-4 — tighter padding for density):
  Row 1 — 6 KPI cards (grid-cols-6, compact, h-20):
    Active Cases 45, New This Week 14 (+22% green), Active Patrols 8, Officers On Duty 42, Open Alerts 3 (red pulse), AI Hotspots 6
    Each: bg-[#111827] border border-white/8 rounded-lg p-3. Number 20px bold. Label 11px #94A3B8. Tiny sparkline (30px wide).

  Row 2 — Split (gap-4):
    LEFT (65%) — "City Overview" dark map (h-[340px] bg-[#111827] rounded-xl border border-white/8):
      Dark tiles with red/yellow/green hotspot zones. Blue pulsing dots for patrol officers. Subtle grid overlay.
      Map title overlay top-left: "Adama City" + "LIVE" green badge.
    RIGHT (35%) — "Live Alert Feed" (bg-[#111827] rounded-xl border border-white/8, h-[340px] overflow-y-auto):
      "Alerts" #F8FAFC 16px + "Broadcast New" red button top-right.
      5 alert items:
        Each: type icon (🚨/⚠/🔍), Priority badge (red/amber/blue), title #F8FAFC 14px, message preview #94A3B8 12px truncated, "3m ago" #64748B, acknowledged "✓ 8/12" #94A3B8.
        Separator lines between items.

  Row 3 — Two charts (gap-4):
    LEFT: "Cases by Station" stacked BarChart (open=blue, investigating=amber, closed=green per station). Dark bg.
    RIGHT: "Crime Trend — 12 Months" AreaChart with blue gradient fill, tooltip. Dark bg.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same commander dashboard in light: cards bg-white border-slate-200 shadow-sm. Map light tiles (CartoDB Positron) with same colored zones. Alert feed bg-white. Charts bg-white with slate-100 grid. Same dense layout.
```

---

## SCREEN 21 — Commander Full Hotspot Map

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Same concept as public hotspot map (Screen 8) but for commanders — more data, more controls.

FULL-BLEED dark map with hotspot zones + blue officer markers with trail lines.

LEFT FLOATING PANEL (360px, bg-[#111827]/90 backdrop-blur-xl rounded-xl border border-white/8):
  "AI Hotspot Analysis" #F8FAFC + "LIVE" green badge
  Model info card: "K-Means + DBSCAN" #94A3B8, "Accuracy: 87%" green, "Last trained: Mar 12" #64748B
  Crime Type filter select + Time Range select (Morning/Day/Night/Full)
  "Refresh Predictions" #3B82F6 button with spinner
  Zone list: 5 zones — name + colored dot + confidence bar (thin, colored fill)
  "Export Analysis" outline button

TOP-RIGHT: zoom, fullscreen, layer toggles (Zones on/off, Officers on/off) — dark styled.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same commander hotspot map in light: light map tiles, same zones. Panel bg-white/90 border-slate-200.
```

---

## SCREEN 22 — Alert Broadcasting

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827 | Input bg: #1E293B
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Alert broadcasting page. Same commander sidebar.

SECTION 1 — "Broadcast New Alert" card (bg-[#111827] rounded-xl border border-white/8 p-6):
  Two columns:
    LEFT: Alert Type select (🚨 Emergency / 🔴 Wanted / 🟠 Missing / ⚠ Crime Alert). Priority radio group (Low=green, Medium=amber, High=red — visual colored buttons). Title input. Message textarea. Link to Case (Command search optional).
    RIGHT: Recipients: Radio "All Officers" / "By Station" (→ station select) / "Specific Officers" (→ Command multi-select with avatars + badge#). Optional location map pin.
  Bottom: Large red "🚨 Broadcast Alert" button (bg-[#EF4444] h-12 px-8).

SECTION 2 — "Active Alerts" table (bg-[#111827] rounded-xl):
  Columns: Type icon, Title, Priority badge, Recipients count, Acknowledged (progress bar), Created, Actions (Resolve, View).
  6 rows.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same alert broadcasting in light: cards bg-white border-slate-200. Inputs bg-[#F8FAFC]. Broadcast button stays red. Same layout.
```

---

## SCREEN 23 — Active Patrols Map

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Active patrols monitoring. Same commander sidebar.

SPLIT LAYOUT:
  LEFT (60%) — Dark map (rounded-xl border border-white/8):
    Blue shield markers for each officer. Dotted trail lines showing GPS routes. Cluster markers when zoomed out.
    Click marker → popover: photo, name, badge, station, duration.

  RIGHT (40%) — Panel (bg-[#111827] rounded-xl border border-white/8):
    "Active Patrols" #F8FAFC 18px + "12" blue badge. Search input.
    Scrollable officer list (12 items):
      Each row: Avatar (32px) + Name #F8FAFC + Badge# JetBrains Mono #64748B + Station #94A3B8 + Duration "2h 34m" #3B82F6 + Status badge (active=blue, responding=red)
      Click row → map pans to officer.
    Summary footer: "Total: 48h patrol today" + "Avg shift: 4h" + "3 responding".
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same patrols in light: light map tiles. Panel bg-white border-slate-200. Same layout.
```

---

## SCREEN 24 — Officer Web Dashboard

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Simplified officer dashboard. Slim sidebar: Dashboard, My Cases, ID Check, Alerts, My Reports.

CONTENT:
  Top: "Off. Alemu Worku" #F8FAFC + "POL-067" JetBrains Mono #64748B + large duty toggle Switch (green when on).
  
  "My Assignments" — 3 case cards (bg-[#111827] rounded-xl border border-white/8 p-4): Case#, crime badge, priority badge, status, "View →".
  
  "Recent Alerts" — 5-item feed (bg-[#111827] rounded-xl): type icon, title, time, "Acknowledge" button (green).
  
  "Quick ID Check" — inline: search input + "Check" button → result card (status badge: CLEAR green / WANTED red).
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same officer dashboard in light: cards bg-white border-slate-200 shadow-sm. Same layout.
```

---

## SCREEN 25 — Evidence Detail (Sheet)

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Sheet drawer (600px, right side) over a dimmed background.

LEFT of sheet: Large evidence photo (h-64) + QR code (rendered, with "Print QR" button) + Type badge "Physical" + Status "In Analysis" blue badge + Description text + Location mini map + Case# link.

RIGHT — "Chain of Custody" vertical timeline:
  🟢 "Collected by Off. Meron (POL-042)" — Mar 10, 14:30 — "Found near entrance"
  📦 "Received by Cust. Alemu (POL-018)" — Mar 10, 16:45 — "Evidence room intake"
  🔬 "Sent to Forensics Lab" — Mar 11, 09:00
  Current: "In Analysis" blue pulsing badge

"Transfer Evidence" button → Dialog: officer select, reason, notes.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same evidence sheet in light: bg-white border-slate-200. Timeline dots keep colors. Map light tiles. Same layout.
```

---

## SCREEN 26 — Reports Page

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Reports generation page. Sidebar with admin nav.

"Generate Report" card (bg-[#111827] rounded-xl p-5):
  Type select (Daily/Weekly/Monthly) + Period calendar range picker + Station select + "Generate" #3B82F6 button.

"Saved Reports" table (bg-[#111827] rounded-xl):
  Columns: Title, Type badge, Period, Generated By, Date, Actions (View icon, Export PDF icon).
  6 rows.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same reports page in light: bg-white border-slate-200. Same layout.
```

---

## SCREEN 27 — Audit Logs

### [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, DARK theme, DESKTOP layout.

---

Read-only audit logs. Strict, institutional feel. Sidebar admin nav.

BANNER (full-width, bg-[#111827] border border-white/8 p-3): "🔒 System Audit Trail — Immutable Record" #F8FAFC centered.

FILTERS toolbar: User search (Command) + Action Type select + Entity Type select + Date Range calendar.

DATATABLE (bg-[#111827] rounded-xl, dense):
  Columns: Timestamp (JetBrains Mono #64748B 12px), User (Avatar 24px + Name + Badge#), Action (colored tag: LOGIN=green, CASE_CREATE=blue, EVIDENCE_ADD=amber, SECURITY=red), Entity, IP Address (mono), Details (chevron expand)
  Click row → inline expansion with JSON details bg-[#0B0F1A] p-3 rounded mono text.
  Security events (TAMPER_ATTEMPT, LOGIN_FAILED): red left border + bg-[#EF4444]/5 row.
  10+ rows, dense. Monospace feel throughout.
```

### [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 1440×900px, LIGHT theme, DESKTOP layout.

---

Same audit logs in light: bg-white border-slate-200. Banner bg-[#F8FAFC]. Security rows bg-[#FEF2F2]. JSON expansion bg-[#F8FAFC]. Same dense layout.
```

---

## SCREENS 28-34 — Mobile App (7 Screens)

> All mobile screens use the MOBILE lock at 390×844px.

### SCREEN 28 — Mobile Login [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Accent: #D4A010 | Input bg: #1E293B
  Touch targets: min 48px height
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout. NOT desktop.

---

Mobile officer login. Full screen, no navbar.
  Top (40%): Dark gradient bg, centered gold shield icon (80px) with glow. "SafeNet" 24px bold white. "Field Operations" #94A3B8.
  Bottom (60%): bg-[#111827] rounded-t-3xl p-6.
    "Sign In" 24px white. "Enter your credentials" #94A3B8.
    Input: Badge Number (h-12, bg-[#1E293B], rounded-lg, badge icon).
    Input: Password (h-12, same style, lock icon, eye toggle).
    Checkbox "Remember me" #94A3B8.
    "Sign In" button full-width h-14 bg-[#3B82F6] rounded-xl.
    "🔒 Secure connection" #64748B centered 12px.
```

### SCREEN 28 — Mobile Login [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout. NOT desktop.

---

Same mobile login in light: Top gradient #1E3A5F → #2563EB (navy blue) with white shield. Bottom bg-white. Inputs bg-[#F8FAFC] border-[#CBD5E1]. Button bg-[#2563EB].
```

### SCREEN 29 — Mobile Home (Patrol HUD) [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  Primary: #3B82F6 | Card bg: #111827
  Touch targets: min 48px | Bottom tabs: 5 icons
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

Top bar: "Off. Alemu" left + "POL-067" mono right + bell icon (red dot).
Large duty toggle: centered, green "ON DUTY" switch (prominent, 64px tall).

4 action tiles (2×2 grid, gap-4, each ~160px × 120px, rounded-xl):
  "ID Check" — bg-[#3B82F6]/10 border border-[#3B82F6]/20, fingerprint icon large, #3B82F6 text
  "Field Report" — bg-[#10B981]/10 border border-[#10B981]/20, clipboard icon, #10B981 text
  "Evidence" — bg-[#F59E0B]/10 border border-[#F59E0B]/20, camera icon, #F59E0B text
  "Alerts" — bg-[#EF4444]/10 border border-[#EF4444]/20, bell icon, #EF4444 text + "3" red badge

Current assignment card (bg-[#111827] rounded-xl p-4): Case# mono, crime badge, "Tap to view".

BOTTOM TABS (h-20 bg-[#111827] border-t border-white/5): Home (active blue), Cases, Alerts, Map, Profile.
```

### SCREEN 29 — Mobile Home [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same HUD in light: bg-white. Tiles: bg-[#3B82F6]/5 etc (softer). Card bg-[#F8FAFC] border-slate-200. Tabs bg-white border-t border-slate-200. Active tab #2563EB.
```

### SCREEN 30 — Mobile ID Verification [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

ID verification screen. Top bar: "← Back" + "ID Verification".
Large search input (h-14, bg-[#1E293B], full width): "National ID" + scan icon button right.

RESULT card (bg-[#111827] rounded-xl p-5):
  Photo placeholder (80px circle) centered.
  Name: "Abebe Kebede" white 20px bold centered.
  FULL-WIDTH STATUS BANNER:
    If CLEAR: bg-[#10B981] rounded-lg py-3 "✅ CLEAR — No active warrants" white bold centered
    If WANTED: bg-[#EF4444] rounded-lg py-3 "🚨 WANTED — Active Warrant" white bold + pulsing
    If MISSING: bg-[#F97316] "🟠 MISSING — Active Search"
  Details: ID (masked), Last known: location, "3 prior offenses" with arrow to expand.
  "View Full Record" blue button full-width.

Bottom tabs.
```

### SCREEN 30 — Mobile ID [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same ID check in light: input bg-[#F8FAFC]. Card bg-white border-slate-200. Status banners keep their colors (green/red/orange). Text #0F172A.
```

### SCREEN 31 — Mobile Field Report [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

Scrollable form. Top bar: "← Back" + "Field Report".
Offline banner (if applicable): "📡 Offline — will sync when connected" bg-[#F59E0B]/10 text-[#F59E0B].

Crime type: Large icon buttons in 2-column grid (not dropdown) — "Assault" 🔪, "Theft" 💰, "Burglary" 🏠, "Vehicle" 🚗, "Drug" 💊, "Other" ⚡. Selected: blue border + blue bg/10.

Textarea: "Description" h-24 bg-[#1E293B].
Location card: Auto GPS "📍 Lat: 8.5469, Lng: 39.2691" + mini dark map (h-32) + "Refresh" icon.
Date/time: auto-filled, editable.
"📸 Take Photo" large button (h-14 bg-[#111827] border-dashed border-white/20 rounded-xl, camera icon).
"Submit Report" full-width bg-[#3B82F6] h-14 rounded-xl.
Bottom tabs.
```

### SCREEN 31 — Mobile Field Report [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same form in light: inputs bg-[#F8FAFC]. Crime buttons: selected bg-[#2563EB]/5 border-[#2563EB]. Map light tiles. Camera button bg-[#F8FAFC] border-dashed border-slate-300.
```

### SCREEN 32 — Mobile Evidence Collection [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

Evidence collection screen. "← Back" + "Collect Evidence".
Case selector: select linked case (bg-[#1E293B]).
"📸 Take Photo" huge button (h-20, full-width, bg-[#111827] border border-white/10 rounded-xl, camera icon 32px).
Evidence type pills: "Physical" "Digital" "Document" "Photo" "Video" — horizontal scroll, selected = blue filled.
Description textarea (bg-[#1E293B] h-20).
"Generate QR" button → QR code card (bg-[#111827] rounded-xl, centered QR image + "Print" + "Share").
"Submit Evidence" full-width bg-[#3B82F6] h-14.
Bottom tabs.
```

### SCREEN 32 — Mobile Evidence [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same evidence in light: inputs bg-[#F8FAFC]. Pills: selected bg-[#2563EB] text-white, unselected bg-[#F8FAFC] border-slate-200. QR card bg-[#F8FAFC].
```

### SCREEN 33 — Mobile Alerts [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

Alerts feed. Top bar: "Alerts" + filter icon.
Scrollable list of alert cards (bg-[#111827] rounded-xl p-4, full-width, gap-3):
  Each: colored left border (red=emergency, amber=warning, blue=info). Type icon. Priority badge top-right.
  Title #F8FAFC 15px. Message preview #94A3B8 13px truncated 2 lines. "5 min ago" #64748B.
  "Acknowledge" green button (h-10). Acknowledged cards: green ✓ overlay, muted.

Pull-to-refresh indicator. 6 alert items.
Bottom tabs (Alerts tab active, with red badge count).
```

### SCREEN 33 — Mobile Alerts [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same alerts in light: cards bg-white border-slate-200 shadow-sm. Colored borders stay. Text #0F172A / #475569.
```

### SCREEN 34 — Mobile Profile [DARK]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: DARK mode ONLY — background #0B0F1A
  ⚠️ OUTPUT MUST BE: exactly 390×844px, DARK theme, MOBILE layout.

---

Officer profile. Top bar: "Profile" + settings gear icon.
Large avatar (96px circle) centered + "Off. Alemu Worku" 20px bold white + "POL-067" JetBrains Mono #3B82F6 + "Patrol Officer" #94A3B8 + "Adama Central" #64748B.

Stats row (3 cards, horizontal): "12 Cases" | "28 Reports" | "164h Patrol" — each bg-[#111827] rounded-lg p-3.

Menu items (bg-[#111827] rounded-xl, list):
  "Edit Profile" → | "Change Password" → | "Notification Settings" → | "Language" → | "Theme" toggle
  Separator
  "Sign Out" #EF4444 →

Bottom tabs (Profile active).
```

### SCREEN 34 — Mobile Profile [LIGHT]

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 390 × 844px (iPhone 14 / mobile)
  Theme: LIGHT mode ONLY — background #FFFFFF
  ⚠️ OUTPUT MUST BE: exactly 390×844px, LIGHT theme, MOBILE layout.

---

Same profile in light: bg-white. Stats cards bg-[#F8FAFC] border-slate-200. Menu bg-white border-slate-200. Name #0F172A.
```

---

## SCREEN 35 — Component Library

```
⚙️ LOCK — DO NOT DEVIATE FROM THESE SETTINGS:
  Canvas: 1440 × 900px (desktop web)
  Theme: SPLIT — LEFT HALF dark (#0B0F1A), RIGHT HALF light (#FFFFFF)
  ⚠️ OUTPUT MUST BE: exactly 1440×900px. Show DARK on left, LIGHT on right for every component.

---

Design a component library reference sheet for SafeNet Adama. Left 720px = dark mode, Right 720px = light mode. Show identical components on each side.

ROW 1 — Buttons: Primary (#3B82F6), Secondary (#D4A010), Destructive (#EF4444), Outline, Ghost. States: default, hover, disabled, loading. Sizes: sm, md, lg.

ROW 2 — Inputs: Text, Password (eye toggle), Search (icon), Textarea, Select, Multi-select tags, Date picker, File upload. States: default, focused, error, disabled.

ROW 3 — Badges: active (green), pending (amber), investigating (blue), under_review (violet), closed (gray), critical (red), wanted (red glow), missing (orange glow), clear (green).

ROW 4 — Cards: Stat card, Case card, Person card, Alert card, Evidence card, Station card.

ROW 5 — Table: Header, data rows (zebra), sorted column, hover row, action dropdown.

ROW 6 — Dialogs: Confirm modal, Sheet drawer, Command palette (⌘K).

ROW 7 — Navigation: Sidebar expanded + collapsed, Top bar, Mobile bottom tabs.

ROW 8 — Feedback: Toast (success/error/warning/info), Spinner, Skeleton card, Empty state.

ROW 9 — Map: Dark tile + Light tile, Hotspot zone, Officer marker, Station marker.

Dense grid layout — every row visible.
```

---

## FULL SCREEN CHECKLIST

| # | Screen | Viewport | Prompts |
|---|--------|----------|---------|
| 1 | Landing Page | 1440×900 | [DARK] + [LIGHT] |
| 2 | Report Crime Step 1 | 1440×900 | [DARK] + [LIGHT] |
| 3 | Report Crime Step 2 | 1440×900 | [DARK] + [LIGHT] |
| 4 | Report Crime Success | 1440×900 | [DARK] + [LIGHT] |
| 5 | Track My Case | 1440×900 | [DARK] + [LIGHT] |
| 6 | Wanted Persons | 1440×900 | [DARK] + [LIGHT] |
| 7 | Missing Persons | 1440×900 | [DARK] + [LIGHT] |
| 8 | Public Hotspot Map | 1440×900 | [DARK] + [LIGHT] |
| 9 | Login | 1440×900 | [DARK] + [LIGHT] |
| 10 | CSO Dashboard | 1440×900 | [DARK] + [LIGHT] |
| 11 | CSO Report Review | 1440×900 | [DARK] + [LIGHT] |
| 12 | Admin Dashboard | 1440×900 | [DARK] + [LIGHT] |
| 13 | Case Assignment Dialog | 1440×900 | [DARK] + [LIGHT] |
| 14 | User Management | 1440×900 | [DARK] + [LIGHT] |
| 15 | Station Management | 1440×900 | [DARK] + [LIGHT] |
| 16 | Wanted/Missing Registry | 1440×900 | [DARK] + [LIGHT] |
| 17 | Investigator Dashboard | 1440×900 | [DARK] + [LIGHT] |
| 18 | Case Detail (Tabbed) | 1440×900 | [DARK] + [LIGHT] |
| 19 | Criminal Records Search | 1440×900 | [DARK] + [LIGHT] |
| 20 | Commander Dashboard | 1440×900 | [DARK] + [LIGHT] |
| 21 | Commander Hotspot Map | 1440×900 | [DARK] + [LIGHT] |
| 22 | Alert Broadcasting | 1440×900 | [DARK] + [LIGHT] |
| 23 | Active Patrols Map | 1440×900 | [DARK] + [LIGHT] |
| 24 | Officer Dashboard | 1440×900 | [DARK] + [LIGHT] |
| 25 | Evidence Detail Sheet | 1440×900 | [DARK] + [LIGHT] |
| 26 | Reports Page | 1440×900 | [DARK] + [LIGHT] |
| 27 | Audit Logs | 1440×900 | [DARK] + [LIGHT] |
| 28 | Mobile Login | 390×844 | [DARK] + [LIGHT] |
| 29 | Mobile Home HUD | 390×844 | [DARK] + [LIGHT] |
| 30 | Mobile ID Check | 390×844 | [DARK] + [LIGHT] |
| 31 | Mobile Field Report | 390×844 | [DARK] + [LIGHT] |
| 32 | Mobile Evidence | 390×844 | [DARK] + [LIGHT] |
| 33 | Mobile Alerts | 390×844 | [DARK] + [LIGHT] |
| 34 | Mobile Profile | 390×844 | [DARK] + [LIGHT] |
| 35 | Component Library | 1440×900 | [SPLIT] |

**Total: 35 screens × 2 modes = 69 prompts + 1 component library = 70 total prompts**
