# PRD: Family Customer View — Website Prototype for ProWealth

| | |
|---|---|
| **Document type** | Product Requirements Document (PRD) + full project context handoff |
| **Version** | 3.0 (30 Nov 2026). Changes vs 2.0: **presentation-only context added** — the prototype is shown only at the kompre exam, only the Family Customer View page is demonstrated, the only user is the **Private Banker (PB)**, and **everyone may open it (no login, no roles, no access gating)**. Role switch / access-denied demo removed from scope. Changes vs 1.0: wireframes removed; business rules and edge cases added (§8A). |
| **Owner** | Fauzan Ibrahim Irsyad (BFLP Batch 14, Wealth Management track) |
| **Audience** | A new agent/developer with **zero prior context**. Everything needed to start building is in this file. |
| **Deliverable being requested** | A clickable **website prototype** that simulates a new "Family Customer View" feature inside BRI's ProWealth application |
| **Input assets the agent will receive** | (1) Screenshot of the ProWealth UI (`wealth.bri.co.id/onboarding/create`, left sidebar + top bar + form card). (2) Screenshot of the "Fitur Marketing Desk" menu list (11 items). Both are described in §6. The prototype must be built by **extending that same page/shell**. |
| **Primary language of the product UI** | Indonesian (everyday, simple). This document is in English for the agent; all user-facing copy is specified in Indonesian. |

---

## 0. How to read this document (TL;DR for the agent)

1. **What you are building:** a web prototype that looks and behaves like the existing ProWealth app, with **one new left-sidebar menu item: "Family Customer View"**. Clicking it opens a page where a Relationship Manager (RM / Private Banker) enters a **Nomor Kartu Keluarga (KK)** and a **CIF** (customer ID). After submitting, the page shows the customer's name (example: **Otiv**), their **Customer Portfolio Statement (CPS)**, and a **"Family Linked"** panel. Clicking "Family Linked" reveals Otiv's family relations, **the number of family members and each member's CPS**, and a **consolidated family-level portfolio** (sum of all members' CPS).
2. **Why:** BRI's ProWealth today shows only individual CPS. It has no link between family members' CIFs, so a Private customer's family is invisible. This prototype is the "solution demo" of a graduation project (kompre) at BRI's BFLP program. See §1–§4.
3. **This is a prototype / simulation, not a production integration.** Use **synthetic (fake) data only**. No real customer data, no real BRI backend. Front-end only is fine (static mock JSON). See §5 (scope) and §10 (data).
4. **Visual fidelity matters.** The prototype should look like it is *inside* ProWealth (same sidebar, top bar, header banner, card style), so the audience believes "this is one more menu in the tool they already use." See §6.
5. **Defaults are given for every ambiguity** (marked **[DEFAULT]**) so you do not need to ask the owner. Open questions are listed in §14 — proceed with the defaults and flag them in your final message.
6. **Business rules and edge cases are in §8A.** They come from an interview with the owner and are **decisions, not suggestions**. Examples: one family = **one KK only**; one CIF = one active KK; the family anchor is the Private customer with the **largest funds** in the KK; joint accounts are **counted once**. Read §8A before writing any data logic.
7. **No wireframes in this PRD.** Layout, spacing, and visual design are for you (the implementing agent) to decide while matching the ProWealth screenshots. This document specifies **content, behaviour, data, and rules** only.
8. **Presentation-only prototype (important).** It is used **only to demo at the kompre exam**. Only the **Family Customer View page** will be shown. The only user persona is the **Private Banker (PB)**. For the exam **everyone can access it**: **no login, no roles, no permission checks**. Access rules that exist in the real system (anchor's PB only, logging) are documented as production rules (§8A) but **not simulated**. The app should open **directly on the Family Customer View page** (see §13A).
9. **Language/format rules for anything you tell the owner:** simple, everyday, human Indonesian; short; no long-winded text; be honest about caveats.

---

## 1. Project background (full context dump)

### 1.1 Who the owner is
- **Fauzan Ibrahim Irsyad**, participant of **BFLP (BRI Future Leaders Program) Batch 14**, **Wealth Management** track, currently on-the-job training (OJT) at **Sentra Layanan Prioritas (SLP) Makassar**.
- The owner is preparing a **"kompre" (comprehensive presentation/exam)** — a final project pitched to mentors/assessors. It is judged on a "Minto pyramid / SCR (Situation–Complication–Resolution), start with executive summary" logic.
- The owner's task in kompre is to **sell/propose an innovation idea**, not to build the production system. The website in this PRD is a **demonstration/simulation** shown **separately from the slide deck** (the owner said: "simulasi dashboard ia tampilkan terpisah dari deck").

### 1.2 Evolution of the topic (so you understand why this feature exists)
The kompre topic changed several times. Final state (28 Nov 2026):

| Date | Topic status |
|---|---|
| Oct 2026 | Idea #1: **Private Family Benefit** (earlier "Family Tree Membership"): spouse/children of a Private customer get a Private title + Private debit card if each has ≥ Rp2 M in BRI. Benchmark: CIMB Niaga Preferred. A simplified BC ratio was built (100 Private customers × 2 family members × Rp2 M new funds). |
| 25 Nov | Mentor guidance: study **family office** in banks. Owner planned a storyline: Private Family Benefit → proposal of **"Family Link"** (an attribute linking CIFs of one family) as back story → Family Tree runs on top of the link → ecosystem goal → family office. Premise: BRI has **no system mechanism that links CIFs of one family**; matching is manual via KK. |
| 26 Nov | Main topic briefly became "family office projection to BRI Wealth Management". |
| **28 Nov (current)** | **Final title: "Optimalizing Private Family Tree"**. Same single concept (family tree), reframed: propose a **single-page mock-up "Family Customer View"** (menu **"Linked Family"**) in ProWealth so a Private customer's family (anchor = UBO) becomes visible and the family portfolio is consolidated. |

### 1.3 Deliverables the owner is producing (for context; you are only asked for the website)
1. A **Claude Doc** "Draft Final Topik Kompre: Optimalizing Private Family Tree" (not yet aligned with latest deck).
2. A **pitch deck, max 10 slides** (incl. cover + thank-you), official BRI template "Panduan Presentasi Kompre BFLP" (20 × 11.25 in, Inter font). Current working file: `Private_Family_Tree_Pitch_Deck_Fauzan_v2_IDN.pptx` (11 slides; owner must trim to 10).
3. **This website prototype** = "dashboard simulation" shown outside the deck.

### 1.4 Storyline of the pitch deck (the website must be consistent with it)
1. Cover — "Optimalizing Private Family Tree — Family Customer View on ProWealth".
2. **Indonesia context:** ultra-wealthy (UHNWI, ≥ US$30 M net worth) grew 2,805 (2021) → 3,833 (2026) → forecast 6,966 (2031), +81.7%, fastest in the world (Knight Frank *Wealth Report 2026*).
3. Global private banking: wealth growing fast, centre of gravity shifting to Asia, service unit shifting from individual to family, intergenerational transfer.
4. Family office projection (SFO/MFO counts; service thresholds; Indonesian law UU No. 6/2026 on PFII — Pusat Finansial Internasional Indonesia).
5. **BRI Private = 2% of customers but 28.7% of funds** (1,764 of 88,862 customers; Rp64,86 T of Rp226,07 T average FUM Jan–Oct 2026); competitor benchmark (BNI Private, DBS Treasures Private Client, BCA Solitaire).
6. **Problem — "No Family Link Attached":** ProWealth shows only individual CPS; no relation between CIFs; Tim Data WMG pulls KK data manually; only a fraction of Private customers' families are readable.
7. **Solution — Family Customer View** (**this is what the website simulates**): new menu in ProWealth; tabs *Profil UBO / Linked Family / Portofolio Keluarga*; "Portofolio keluarga = CPS UBO + CPS semua anggota, dalam satu layar".
8. **Business process ("Tools Process")** (see §4.3): A. prepare family data (Tim Data WMG + Compliance); B. used by RM in ProWealth.
9. Impact/measurement: family visible → Family Tree concept can run; one consolidated family portfolio; easier advisory/marketing.
10. Implementation: Mock-up → Validation (pilot family-link attribute) → Integration (stays a ProWealth menu, after IT and Compliance approval); KPIs; risks.
11. Thank you.

---

## 2. Problem statement

**Situation.** BRI Private serves the top customer segment (Private; Rp15 M+ funds [inferred from benefit tier — needs internal confirmation]). One Private customer typically represents an **entire family's** wealth and potential (spouse, children, parents), many of whom are already BRI customers in *Prioritas* or *Non LNP* segments.

**Complication.**
1. **ProWealth shows only individual CPS.** There is **no relation between CIFs**, so every family member "stands alone".
2. **No "Family Link"** — from one Private customer (UBO/anchor), the RM cannot see how many family members are already BRI customers.
3. **KK (family card) data is pulled manually** by Tim Data WMG and only yields **counts of BRI customers per KK**, not a usable relationship view.

**Resolution (proposed).** Add **Family Customer View** to ProWealth: input KK + CIF → see the customer, their CPS, a **Family Linked** view with all family members and each member's CPS, and a **consolidated family portfolio**.

**Business effect (expected).** Family becomes visible → Family Tree concept (Private Family Benefit) becomes runnable → one consolidated family portfolio → easier advisory & cross-sell → supports long-term family-office-style service.

---

## 3. Evidence & numbers (verified from the owner's data; use only for context/labels)

Source file: `Data_KK_dan_CPA.xlsx` (sheets: `KK 16 Nov`, `BC Ratio`, `CPA 31 Okt`, `Sheet2`).

### 3.1 BRI Private vs total (CPA sheet, Jan–Oct 2026)
| Item | Prioritas | Private | Total |
|---|---|---|---|
| Number of customers (NoC) | 87,098 | 1,764 | 88,862 |
| Average FUM Jan–Oct | Rp161,20 T | Rp64,86 T | Rp226,07 T |
| Share of customers | 98.0% | **2.0%** | |
| Share of FUM | 71.3% | **28.7%** | |
| Average FUM per customer | ≈ Rp1,85 M | ≈ Rp36,8 M (≈ 20×) | |

### 3.2 Family composition currently "readable" from the KK data (sheet `KK 16 Nov`, as of 16 Nov)
- File covers **17,805 KK** in total; **320 KK contain at least one Private customer**, with **350 Private customers** in them (350 of 1,764 = 19.8%).
- Customers are only counted in three segments: **Prioritas, Private, Non LNP**. Other customers (e.g., regular) are not visible. The KK data **does not specify relationship type** (spouse/child/parent).

| Composition of the 350 Private customers | Customers | Share |
|---|---|---|
| Alone in their KK (no other family member read in these segments) | 149 | 42.6% |
| With other Private family members only | 38 | 10.9% |
| With Prioritas family members only | 85 | 24.3% |
| With Non LNP family members only | 60 | 17.1% |
| With both Prioritas + Non LNP | 18 | 5.1% |
| **Total with some family read** | **201** | **57.4%** |

- Non-Private family members read: **193** (103 Prioritas + 90 Non LNP).
- The 201 Private customers sit in **171 KK with more than one member**: 133 KK with 2 people, 28 with 3, 10 with 4–6.
- **Correction note:** an earlier deck statement "350 read as having family" overstates it. The defensible figure is **201 of 1,764 (≈ 11%)** have another family member read. Earlier deck slides (v3/Fauzan v2) still show 350/1,414 and a "≈ 780" extrapolation; the owner has been told. This does **not** affect the website, but do not copy the "350 have family" claim into UI copy.

### 3.3 Context data (already on deck slide 2)
UHNWI Indonesia 2,805 → 3,833 → 6,966 (Knight Frank, 2021/2026/2031F); billionaires 33 → 49; USD-millionaires 178.6 K (2023) → 235.1 K (2028F) (UBS 2024 edition).

---

## 4. Solution concept

### 4.1 Core definitions (glossary)
| Term | Meaning |
|---|---|
| **ProWealth** | BRI Wealth Management Group's internal web tool for marketing desk / relationship management (URL pattern `wealth.bri.co.id/...`). |
| **RM / PB** | Relationship Manager / Private Banker — the end user of the feature. |
| **WMG** | Wealth Management Group (BRI division). **Tim Data WMG** = data team. |
| **CIF** | Customer Information File number — BRI's unique customer ID. One person = one CIF. |
| **KK / Nomor KK** | Kartu Keluarga (Indonesian family card). Its 16-digit number groups family members. Currently the only way to infer family relations (manual). |
| **CPS** | **Customer Portfolio Statement** — ProWealth's existing per-customer portfolio view (the only portfolio view that exists today). |
| **Family Link** | Proposed attribute/relationship connecting the CIFs of one family. |
| **Linked Family** | The proposed ProWealth menu/tab showing the linked family members of a customer. (The owner also calls it "**Family Linked**" — treat as the same.) |
| **UBO** | In this project: the **anchor** of the family — the Private customer who is the head/root of the family tree. **Note:** legally "UBO" = beneficial owner (Perpres 13/2018); in the UI prefer the label **"Anchor keluarga (UBO)"** and explain in a tooltip. |
| **Family (keluarga)** | In this feature = **all verified customers who share one active KK number** (one household). Not cross-KK. See §8A. |
| **Anchor selection** | When a KK has several Private customers, the anchor is the one with the **largest total funds** (§8A, D-03). |
| **Segments** | **Private** (top), **Prioritas** (priority banking), **Non LNP** (non "Layanan Nasabah Prioritas" customers within the system's three read segments). |
| **FUM / AUM / Dana kelolaan** | Funds under management. |
| **FBI** | Fee Based Income. |
| **NoC** | Number of Customers. |
| **Rp B / T** | Indonesian shorthand used in the project: **M = miliar (billion)**, **T = triliun (trillion)**, "juta" = million. Display e.g. `Rp38,4 M`. |

### 4.2 Feature summary (from the owner, verbatim intent)
> In the ProWealth application there will be an **additional navigation bar item named "Family Customer View"**. When clicked, there is an **input for Nomor Kartu Keluarga and the customer's CIF**. After input, the **customer name appears (example: Otiv)**; then we can see **Otiv's Customer Portfolio Statement (CPS)**, and there is a **"Family Linked" view** of the customer. When it is clicked, **Otiv's family relations appear**; we can see the **number of family members with each member's CPS**, and we can also see **the portfolio CPS at family level**.

### 4.3 Target business process (what the prototype visualises; from deck slide "Tools Process")
**A. Prepare family data (periodic) — back office, *not* in the prototype UI except as "status"**
1. *Tim Data WMG:* match KK number across CIFs of BRI customers.
2. *Tim Data WMG + Compliance:* verify family relation and customer consent.
3. *Tim Data WMG:* store as **Family Link**; the Private customer becomes **UBO (anchor)**.
- Note: a family relation is **shown only if verified**; access **only for authorised RM** (UU Pelindungan Data Pribadi / Indonesian PDP law).

**B. Used by RM in ProWealth (per customer) — the prototype**
4. PB opens **Family Customer View**, searches the Private customer (UBO).
5. ProWealth shows **UBO profile and Linked Family menu**.
6. ProWealth reads Family Link → shows **number and list of family members** in BRI.
7. ProWealth **merges all members' CPS** into a **family portfolio**.
8. PB uses it for advisory and offers to the family.

**Result:** "RM melihat satu keluarga, bukan satu nasabah saja, langsung di sistem."

---

## 5. Scope

### 5.1 In scope (MVP — must have)
- ProWealth-style app shell (sidebar, top bar, header banner, content card) replicated from the screenshots.
- New sidebar item **"Family Customer View"** (with a "BARU" / "NEW" badge).
- **Lookup screen:** inputs *Nomor KK* + *CIF*, validation, submit.
- **Result screen** with customer identity header (name, CIF, segment, role = UBO) and three tabs: **CPS**, **Family Linked**, **Portofolio Keluarga**.
- **CPS view** for the searched customer (mock CPS).
- **Family Linked view:** family tree + member list with **member count** and **each member's CPS** (drill-down).
- **Family Portfolio view:** consolidated CPS across all members + breakdowns.
- Mock dataset with several test families and edge cases (§10).
- Clearly visible **"Simulasi — data fiktif"** marker.

### 5.2 Should have
- Switching between searched customers (recent searches), print/export of family portfolio to PDF (browser print stylesheet is enough).
- Cross-sell "peluang" panel (products not yet held by members).
- Light/dark toggle in top bar (screenshot shows a sun icon) — can be cosmetic.

### 5.3 Out of scope
- Real BRI backend, authentication, real CIF/KK data, real CPS computation.
- Building the Family Link matching algorithm / back-office tooling (steps A1–A3).
- Mobile-first design (ProWealth is a desktop web tool; make it responsive but optimise for ≥ 1280 px).
- Any claim of legal/compliance approval (the owner states it "needs study with data compliance").
- **Login, user accounts, roles, and any access-denied simulation** — the exam audience can open everything; the Private Banker is the only persona.
- Other sidebar pages (they are inert placeholders; only Family Customer View is demonstrated).
- **Cross-KK families** (parents or married children who live under a different KK) — decided out of scope; see §8A D-01.
- **KK that contain no Private customer** — not searchable (§8A D-06).
- **Private Family Benefit eligibility flag** (≥ Rp2 M) — separate topic in the kompre; not shown here (§8A D-13).
- **Loans / financing (pembiayaan)** — not displayed or netted (§8A D-11).
- Back-office tooling for correcting KK data (only a mock "data perlu dicek" message).

---

## 6. Existing ProWealth UI reference (from the 2 screenshots)

> The agent will receive the same screenshots. Treat them as the **visual source of truth**. Sample colours/sizes directly from the images. The description below is what the owner's screenshots show.

### 6.1 Screenshot 1 — "Tampilan Pro Wealth" (`wealth.bri.co.id/onboarding/create`, Chrome, tab title "Wealth")
**Left sidebar (white, ~240 px wide):**
- Logo at top-left: stylised "P" + text **"prowealth"** (small logotype), with a small circular settings/collapse icon on the right of the logo row.
- **Dashboard** (icon + label).
- Section label (grey, small): **"Marketing Desk"**.
- **Onboarding** (expandable, chevron) → sub-items: **Input Form** *(active: blue rounded pill with white text)*, **List Draft**, **List Approval**, **List Reject**, **All List**.
- **My Customer**
- **Upgrade / Downgrade** (chevron)
- **Customer Maintenance** (chevron)
- **Birthday Data**
- **Customer Handover** (chevron)
- **Marketing Plan** (chevron)
- **Card Processing** (chevron)
- (More items continue below the fold — see screenshot 2.)
- Each item: small outline icon at left, 13–14 px label, grey text; active item = solid blue pill with white text.

**Top bar (transparent over the banner image), right-aligned:** sun icon (theme toggle), notification bell with **red dot badge**, user avatar (dark circle with person icon).

**Header banner:** a full-width photo banner of a **"BRI prioritas"** lounge (dark blue/white interior) behind the page title. Title is in a **script/italic display font for the first letter** — "*F*orm Add New Customer" — with white subtitle "We protect your privacy and personal data".

**Content card:** a large **white rounded card** overlapping the banner. Inside: a **4-step stepper** (circles connected by a line; completed steps = blue circle with white check; current = blue ring) with labels *Customer Information → Product Information → Customer Facilities → Customer Investment*. Below: section titles in bold small text ("Customer Investment", "Informasi Tujuan Investasi Nasabah", "Kewajiban Perpajakan", …), **outlined dropdowns** with floating labels and red asterisks for required fields ("Wajib Pajak *").

**A large blue circle with "1"** appears at the bottom-right: it is an annotation marker added by the owner for presentation (not part of the app). Do not reproduce it unless used as a callout feature.

### 6.2 Screenshot 2 — "Fitur Marketing Desk" (slide image)
Title "Fitur Marketing Desk" and a numbered list (blue outlined circles with number, blue underlined link text):
1 Onboarding · 2 My Customer · 3 Fitur Upgrade/Downgrade · 4 Customer Maintenance · 5 Birthday Data · 6 Customer Handover · 7 Marketing Plan · 8 Card Processing · 9 Products · 10 FAQ · 11 Upgrade Retail.

→ The sidebar of the prototype should contain **all 11 features** (+ Dashboard), in this order, **plus the new item**.

### 6.3 Where to put the new menu **[DEFAULT]**
Place **"Family Customer View"** in the *Marketing Desk* section **directly under "My Customer"** (customer-related items together), with a small blue **"BARU"** badge. It is a top-level item (no chevron needed), with sub-pages handled by tabs inside the page, not by sidebar sub-items. If the owner prefers another spot it is a one-line config change — **make sidebar items data-driven**.

### 6.4 Visual style tokens **[DEFAULT — verify against screenshot]**
| Token | Value |
|---|---|
| Primary blue (BRI) | `#0057C2` |
| Navy | `#003A70` |
| Sky | `#71C5E8` |
| Pale blue bg | `#EAF7FC` |
| Soft grey bg | `#F3F6FA` |
| Border grey | `#BFC7D1` / `#E5E7EB` |
| Text | `#111827` (primary), `#6B7280` (secondary) |
| Font | **Inter** (fallback system-ui) |
| Card radius | 12–16 px; soft shadow |
| Active nav | solid primary-blue rounded pill, white text |
Sidebar and card colours should be taken from the screenshot if they differ slightly.

---

## 7. Users & access

| Persona | Description | Access in the prototype |
|---|---|---|
| **Private Banker (PB)** | The only user of the real feature: the PB who serves Private customers and wants to see the customer's family and family portfolio | **Everything.** No login. |
| Exam audience (mentors/assessors) | Watch the demo, may open the link themselves | **Everything.** Same as PB; nothing is gated. |

- **No authentication, no roles, no permission checks** in the prototype. Anyone with the link can use all screens, including all members' CPS.
- **Production rules (documented, not simulated):** in the real system only the PB assigned to the family anchor would see family data and every member's CPS, access would be logged, and anchor handover would move access (D-05, EC-12, EC-27, EC-29). Keep these in the PRD so the owner can explain them verbally if asked; do **not** build UI for them.
- Display name in the top bar **[DEFAULT]**: "Fauzan Ibrahim — Private Banker" (fictional display; no real credentials). The word "RM" in this document means the PB.

## 8. Functional requirements

IDs: **FR-xx**. Priority: **M** = must, **S** = should, **C** = could.

### 8.1 Shell & navigation
| ID | Pri | Requirement |
|---|---|---|
| FR-01 | M | Replicate ProWealth shell: left sidebar, top bar (theme icon, bell with red dot, avatar), header banner with page title, white content card. |
| FR-02 | M | Sidebar contains Dashboard + Marketing Desk features 1–11 + **Family Customer View** (BARU badge). Expandable groups behave like the screenshot (Onboarding expands to Input Form / List Draft / List Approval / List Reject / All List). |
| FR-03 | M | Clicking "Family Customer View" routes to `/family-customer-view` and highlights it as active (blue pill). |
| FR-04 | S | Other menu items are present but **inert placeholders** (clicking shows a small toast "Halaman contoh — di luar simulasi"). Only **Family Customer View** is a working page. Replicating the **Onboarding → Input Form** page from the screenshot is optional (C); it is not demonstrated at the exam. |
| FR-05 | M | A persistent subtle ribbon/badge: **"Simulasi konsep — data fiktif"**. |

### 8.2 Lookup (search) screen — route `/family-customer-view`
Header banner title: **"Family Customer View"**, subtitle: **"Lihat satu keluarga nasabah Private, bukan satu nasabah saja"**.

| ID | Pri | Requirement |
|---|---|---|
| FR-10 | M | Two required inputs: **"Nomor Kartu Keluarga (KK)"** (16 digits, numeric) and **"CIF Nasabah"** (numeric/alphanumeric, see §10.1). Outlined fields with floating labels and red asterisks, like ProWealth forms. |
| FR-11 | M | Primary button **"Cari"**; secondary **"Reset"**. Enter key submits. |
| FR-12 | M | Client-side validation: empty → "Wajib diisi"; KK not 16 digits → "Nomor KK harus 16 digit"; CIF empty/invalid → "CIF tidak valid". |
| FR-13 | M | **Lookup logic** (full rules in §8A): (a) CIF not found → "Nasabah tidak ditemukan". (b) CIF found but KK differs from the CIF's active KK → "Nomor KK tidak sesuai dengan CIF nasabah". (c) CIF/KK has a **data-quality problem** (KK empty, KK conflicting) → "Data KK perlu dicek" (EC-23/24). (d) KK has **no Private customer** → "Keluarga ini belum memiliki nasabah Private" (EC-05). (e) Match and the CIF is the **anchor** → result screen. (f) Match but the CIF is **not the anchor** (a Prioritas/Non LNP member, or a Private who is not the largest) → result screen **opened from the anchor** with a notice "Anda mencari [nama]. Keluarga ditampilkan dari anchor: [nama anchor]." and the searched person highlighted (EC-04). |
| FR-14 | M | Loading state (simulate 600–900 ms spinner/skeleton) after "Cari". |
| FR-15 | S | "Pencarian terakhir" list (last 5 lookups in session) as quick re-open chips. |
| FR-16 | S | Helper box with 2–3 **demo data hints** (e.g., "Coba: Otiv — KK 7371000000000001, CIF 0012345678") so a presenter can demo fast. A "Isi contoh Otiv" button that autofills. |

### 8.3 Result screen — route `/family-customer-view/:cif`
**Customer identity header (always visible):** avatar initials, **customer name (e.g., "Otiv")**, CIF, segment chip (Private/Prioritas/Non LNP), role chip **"Anchor keluarga (UBO)"**, PB/RM name, cabang, data as-of date, verified status chip ("Terverifikasi"), and a **"Ganti nasabah"** action returning to search.

Three tabs below the header: **`CPS`**, **`Family Linked`**, **`Portofolio Keluarga`**. **[DEFAULT]** default tab on arrival = **CPS** (matches the owner's narrative: name appears → see CPS → click Family Linked).

| ID | Pri | Requirement |
|---|---|---|
| FR-20 | M | After successful lookup, show customer name prominently (**"Otiv"** in the demo) before/with the tabs. |
| FR-21 | M | Tab 1 **CPS** shows the searched customer's CPS (see §9.1). |
| FR-22 | M | Tab 2 **Family Linked** is clickable and shows a **count badge** on the tab (e.g., "Family Linked · 4"). |
| FR-23 | M | Tab 3 **Portofolio Keluarga** shows the consolidated family CPS (§9.3). |
| FR-24 | M | Tabs are URL-addressable (`?tab=cps|family|portfolio`) so the presenter can deep-link. |
| FR-25 | S | A "stepper-like" breadcrumb: *Cari → Nasabah → Keluarga → Portofolio Keluarga* (echoes the stepper style in the ProWealth form). |

### 8.4 Family Linked view (tab 2) — the core of the feature
| ID | Pri | Requirement |
|---|---|---|
| FR-30 | M | Summary strip: **jumlah anggota keluarga terhubung** (excluding the anchor, e.g., "3 anggota"), total people incl. anchor ("4 orang"), counts by segment (Private / Prioritas / Non LNP), and **Total dana keluarga** (joint accounts counted once, EC-19). |
| FR-31 | M | **Family tree diagram** (single level is enough): anchor node at the top, member nodes below, each with name, **relation** (Pasangan / Anak / Orang tua / Saudara / Lainnya — "Lainnya" covers e.g., menantu, cucu, mertua), **segment chip**, **total funds**, **status chip** (Aktif / Dormant / Rekening ditutup / Meninggal – proses waris), and **"Di bawah umur"** chip where applicable. Member nodes never claim relations outside the same KK. |
| FR-32 | M | **Member table:** Name · Relasi · CIF (masked) · Segmen · Status · **PB/RM anggota** (informational) · Total dana · FBI YTD · Action "Lihat CPS". Joint accounts carry a "Gabungan" marker in the per-member CPS. |
| FR-33 | M | **Opening a member** (card or row) shows that member's **full CPS** (same CPS component as tab 1) in a drawer/panel, with next/previous navigation. No permission step is needed (prototype has open access; production rule D-05 is not simulated). |
| FR-34 | M | Only **verified** relations are shown. Pending relations are hidden with a note "N hubungan menunggu verifikasi (tidak ditampilkan)". |
| FR-35 | M | **Empty-state variants** (never a generic error): **A** "Belum ada anggota keluarga lain yang tercatat sebagai nasabah BRI" (Private alone in the KK — EC-06); **B** "Hubungan keluarga sedang diverifikasi" (only pending links — EC-07); **C** "Belum ada persetujuan nasabah untuk menampilkan keluarga" (consent missing/withdrawn/anchor changed — EC-08/10). In variants A–C the anchor's own CPS stays visible. |
| FR-36 | S | Layout handles 1–10 members (see EC-18). |
| FR-37 | S | Tooltip on "Anchor keluarga (UBO)": "Nasabah Private dengan dana terbesar di KK ini. Dipilih otomatis oleh sistem." |
| FR-38 | M | A visible footnote on this tab: "Menampilkan anggota dalam satu KK yang sudah menjadi nasabah BRI (Private, Prioritas, Non LNP)." (EC-01, EC-09). |
| FR-39 | S | When the family was opened from a non-anchor search (EC-04), highlight the searched member in the tree and table. |

### 8.5 Family Portfolio view (tab 3)
| ID | Pri | Requirement |
|---|---|---|
| FR-40 | M | Definition line: "Portofolio keluarga = CPS UBO + CPS semua anggota, dalam satu layar". |
| FR-41 | M | KPI cards, **all computed from member data**: **Total dana keluarga** (joint accounts counted once), **Jumlah anggota**, **Rata-rata dana per anggota**, **Kontribusi anchor (%)**, **Total FBI YTD keluarga**. |
| FR-42 | M | **Breakdown by product** (Tabungan, Giro, Deposito, Reksadana, SBN/Obligasi, Bancassurance) — chart + table. **No financing/loan rows** (D-11). |
| FR-43 | M | **Breakdown by member** (each member's share of the family total) — chart + table. Deceased/dormant/closed members stay in the list with their status. |
| FR-44 | M | **Consolidated matrix:** rows = products, columns = anchor + each member + **Total Keluarga**. Where joint accounts exist, show a line "Dikurangi: rekening gabungan yang dihitung sekali" so that Σ member totals − joint duplicates = Total Keluarga (EC-19). |
| FR-45 | S | "Peluang penawaran" panel (indicative): products **not yet held** by each member (empty cells). Exclude deceased and closed members; for minors show the item as "perlu persetujuan wali". |
| FR-46 | S | Print/PDF via print stylesheet; header carries "Simulasi — data fiktif", **tanggal data CPS**, and **tanggal pembaruan Family Link**. |
| FR-47 | C | Toggle "Termasuk / tidak termasuk anchor". |

### 8.6 Cross-cutting behaviours
| ID | Pri | Requirement |
|---|---|---|
| FR-50 | M | **Open access:** no login screen, no role switch, no permission prompts. The app starts on the Family Customer View page for anyone who opens the link. |
| FR-51 | S | **Audit hint (text only):** a small line "Akses data keluarga dicatat (nama, waktu)" under the family view to signal the production behaviour. No log screen is required. |
| FR-52 | M | **Privacy cues:** mask CIF/KK in lists (§11); one-time banner on first open of Family Linked: "Data keluarga adalah data pribadi. Gunakan hanya untuk layanan nasabah (UU Pelindungan Data Pribadi)." |
| FR-53 | S | Number formatting follows Indonesian locale (§12). |
| FR-54 | S | Keyboard navigation and accessible labels for tabs, tree nodes, drawer. |
| FR-55 | M | **Two date stamps** on the result header: "Data CPS per [tanggal]" and "Hubungan keluarga diperbarui [tanggal]"; if CPS is older than 3 days show chip "Data belum diperbarui" (EC-22). |
| FR-56 | C | A "Laporkan data keliru" button on the family view that creates a mock ticket for Tim Data WMG (no real backend). |
| FR-57 | C | A dev-only "Simulasikan pembaruan Family Link" button, **hidden unless the URL has `?dev=1`**, that recomputes anchors from the dataset to demonstrate EC-10/11 live. Never visible in presentation mode. |

## 8A. Business rules and edge cases (from the owner interview — binding)

### 8A.1 Decisions (owner's answers)
| ID | Topic | Decision |
|---|---|---|
| **D-01** | Family boundary | **One family = one KK only.** The feature does not link across different KK numbers. Consequence: parents or married children who have their own KK are **not** shown; "Orang tua" appears only when the parent is on the same KK as the anchor. (The deck mock-up shows "Orang tua" — valid only for same-KK cases.) Cross-KK is a future phase. |
| **D-02** | CIF ↔ KK | **1 CIF = 1 active KK.** When someone moves KK (marriage, divorce, new KK issued), the old link ends (record an end date) and the person belongs only to the new KK. |
| **D-03** | Multiple Private in one KK | The **anchor/UBO is the Private customer with the largest total funds** in that KK; the other Private customers become members (segment chip "Private"). Tie-breaker **[DEFAULT]**: earlier account-open date, then lower CIF number. |
| **D-04** | Search by non-anchor | If the RM searches with the CIF of a non-anchor (Prioritas, Non LNP, or a Private who is not the largest), **show the family from the anchor** with a notice and highlight the searched person. |
| **D-05** | Visibility across RMs | **The anchor's PB sees the full CPS of all members**, whoever serves them. Other RMs see nothing. **Production rule only — not simulated in the prototype (open access for the exam).** |
| **D-06** | KK without Private | **Not in scope**: a KK with only Prioritas/Non LNP cannot be searched. |
| **D-07** | Consent | **Only the anchor's (UBO) consent is needed** for the family to be shown. ⚠ Flagged: the Indonesian PDP law normally needs a lawful basis for each person's data. This is the owner's decision for the prototype; the UI must not claim compliance, and the PRD lists it as a Compliance review item (§16). |
| **D-08** | Minors | Minors **are shown** with a "Di bawah umur" label; consent is via the parent/guardian (the anchor's consent covers them). |
| **D-09** | Joint accounts | A joint account **appears in each owner's CPS** (marked "Gabungan") but is **counted once** in the family total. |
| **D-10** | Member status | Dormant, closed, and deceased members **stay visible with a status chip**; their remaining balances count in the total. For deceased members show "Meninggal – proses waris". |
| **D-11** | Financing & FX | **Funds only.** No loans/financing shown or netted. Foreign-currency balances are converted to rupiah at the as-of date rate, with a footnote. |
| **D-12** | Relation label | Relation (Pasangan/Anak/Orang tua/Saudara/Lainnya) is **assigned during verification** (process step A2). A link cannot be "verified" without it. Before verification the link is not displayed to RMs. |
| **D-13** | Family Benefit | Prototype does **not** flag Private Family Benefit eligibility. |
| **D-14** | Data freshness | **CPS is daily** (as-of H-1); **Family Link is refreshed periodically** (e.g., monthly) by Tim Data WMG. Both dates are shown. |
| **D-15** | Segment change | Anchor is **recomputed at every Family Link refresh**. If no Private customer remains in the KK, the family is no longer accessible in this feature. |
| **D-16** | Bad KK data | If KK is missing or conflicting, **no link is formed**; the RM sees "Data KK perlu dicek" and the case goes to a correction list for Tim Data WMG. |

### 8A.2 Edge-case catalogue (each item = rule + required UI behaviour + test data)
**Family boundary and identity**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-01 | Relatives under another KK (parents, married children) | Not linked (D-01). Footnote on Family Linked tab: members are limited to one KK. | Family A note |
| EC-02 | Person changes KK | Only the **current active KK** counts; old link ends with an end date; RM does not see history **[DEFAULT]**. | Customer "Rina" (moved KK) |
| EC-03 | Two or more Private in one KK | Anchor = largest total funds (D-03); others are members with Private chip; tie-breaker as in D-03. | **Family F** (Budi vs Wati) |
| EC-04 | Searching with a non-anchor CIF | Family opens from the anchor with notice; searched person highlighted (D-04). KK must still match the CIF. | Search "Sari" CIF + Family A KK |
| EC-05 | KK without any Private | Not searchable: "Keluarga ini belum memiliki nasabah Private." (D-06). | KK `…0009` (Prioritas-only) |
| EC-06 | Private alone in the KK (no other readable BRI customer) | Empty state **A**. This is common in real data: **149 of 350 Private customers in the KK file are alone in their KK.** | Customer "Anton" |
| EC-07 | Only pending (unverified) links | Hidden; empty state **B**. | Customer "Lukas" |
| EC-08 | Anchor consent missing or withdrawn | Family hidden; empty state **C**; anchor's own CPS still visible. | Customer "Maya" |
| EC-09 | KK members who are not BRI customers, or customers in other segments | Not shown and not counted; footnote explains. The system cannot tell how many KK members are missing. | Family A footnote |

**Anchor and segment dynamics**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-10 | Anchor changes at refresh (old anchor downgraded, or another member becomes the largest Private) | Recompute anchor (D-15). **[DEFAULT — derived, confirm with Compliance]** consent is tied to the anchor, so after an anchor change the family shows empty state **C** until the new anchor's consent is confirmed. | Dev button FR-57 (`?dev=1`) on Family F |
| EC-11 | A member upgraded to Private with larger funds than the anchor | Becomes anchor at the next refresh (same logic). | Family F variant |
| EC-12 | Anchor handed over to another PB | **Production rule, not simulated.** Access follows the new PB; the old PB loses access. Log both events. | Not simulated (production rule) |

**Member status**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-13 | Dormant member | Visible, chip "Dormant", balance counted (D-10). | Family G (Lina) |
| EC-14 | Closed account, zero balance | Visible, chip "Rekening ditutup", Rp0. | Family G (Tia) |
| EC-15 | Deceased member | Visible, chip "Meninggal – proses waris"; CPS viewable while balances remain; excluded from "Peluang penawaran". | Family G (Pak Salim) |
| EC-16 | Minor (< 18 years) | Visible with "Di bawah umur"; guardian name shown on the member card; offers marked "perlu persetujuan wali". | Family F (Dewi) |
| EC-17 | Member with zero funds | Show Rp0; never hide. | Family G (Tia) |
| EC-18 | Large family | Support up to 10 members (real data: max 6 customers in one KK so far); grid layout; > 10 shows "Lihat semua". | Family B |

**Portfolio calculation**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-19 | Joint account between family members | In each owner's CPS marked "Gabungan"; in the family total counted **once**; the matrix shows a deduction line. Per-member totals may therefore sum to more than the family total. **[DEFAULT]** A joint account shared with someone **outside** the KK counts fully in that member's CPS and is **not** deduplicated. | Family F (joint deposito Rp4,0 M) |
| EC-20 | Loans / financing | Not displayed and not netted (D-11). | — |
| EC-21 | Foreign-currency balance | Converted to rupiah at as-of date; footnote "valas dikonversi dengan kurs [tanggal]". | Family B (USD deposito) |
| EC-22 | Stale data | Show both dates (D-14). If CPS older than 3 days → chip "Data belum diperbarui" **[DEFAULT threshold]**. | Family B (old as-of) |

**Data quality**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-23 | KK empty on the CIF | No link; message "Data KK perlu dicek"; listed for correction (D-16). | Customer "Yoga" |
| EC-24 | Conflicting KK (same CIF with two KK numbers, or same KK tied to inconsistent records) | No link; same message (D-16). | Customer "Zaki" |
| EC-25 | Possible duplicate CIF for one person (same NIK, two CIFs) | Not auto-merged; flagged for Tim Data; risk of double counting noted in §16. | Dev note only |
| EC-26 | Typo in KK at search | "Nomor KK tidak sesuai dengan CIF nasabah" (not "tidak ditemukan"). | Wrong KK + valid CIF |

**Access and privacy**
| ID | Scenario | Rule / behaviour | Test data |
|---|---|---|---|
| EC-27 | RM not assigned to the anchor | **Production rule, not simulated.** Access denied; no family data (D-05). In the prototype every viewer sees the data. | Not simulated |
| EC-28 | Consent basis | Anchor-only consent (D-07); flagged in §16 for Compliance. | — |
| EC-29 | Logging | **Production rule, not simulated** (only the text hint of FR-51). Every family-view open and every member-CPS open would be logged (user, time, anchor, member). | Not simulated |
| EC-30 | Verified-only display | Only verified links with an assigned relation label are shown (D-12). | Family B pending member |
| EC-31 | RM spots a wrong relation | "Laporkan data keliru" (FR-56, mock only); RM cannot edit links. | Button |

## 9. Screen specifications

> **No wireframes in this document.** Visual design, layout, and component styling are the implementing agent's responsibility, guided by the ProWealth screenshots (§6). This section lists only **content requirements**.

### 9.1 CPS (Customer Portfolio Statement) — mock structure **[ASSUMPTION — real CPS fields were not provided]**
The real ProWealth CPS layout is **not** in the screenshots. Build a plausible CPS and make the component **configurable** so the owner can replace fields when a real CPS screenshot is available.

- **Header:** Nama, CIF (masked), Segmen, Status (Aktif/Dormant/Ditutup/Meninggal), "Di bawah umur" chip when relevant, PB/RM, Cabang/Unit, **tanggal data**.
- **Ringkasan:** Total dana kelolaan (FUM); Dana pihak ketiga = Tabungan + Giro + Deposito; Investasi = Reksadana + SBN/Obligasi + Bancassurance; **FBI YTD**. **No financing/loan figures** (D-11).
- **Komposisi produk:** table + chart for Tabungan, Giro, Deposito, Reksadana, SBN/Obligasi, Bancassurance.
- **Daftar rekening/produk** (optional): product, masked account number, balance (rupiah), open date, and a **"Gabungan"** marker for joint accounts (with the other owner's name).
- **Footnotes:** "Valas dikonversi dengan kurs [tanggal data]." Note: "Ini CPS individu. Untuk melihat keluarga, buka tab Family Linked."

### 9.2 States to implement for every screen
Default, loading (skeleton), empty variants A/B/C (FR-35), error (not found / KK mismatch / data KK perlu dicek / KK tanpa Private), stale-data chip, and print.

### 9.3 Suggested routes
| Route | Purpose |
|---|---|
| `/` | Dashboard placeholder (or onboarding form replica) |
| `/onboarding/create` | Replica of screenshot 1 (optional but recommended — proves fidelity) |
| `/family-customer-view` | Lookup screen |
| `/family-customer-view/:cif?tab=cps\|family\|portfolio` | Result (always resolved to the anchor's family; the searched CIF is kept as a highlight parameter) |
| `/family-customer-view/:cif/member/:memberCif` | Deep link to a member's CPS drawer (optional) |

## 10. Data requirements (mock/synthetic)

### 10.1 Identifiers **[DEFAULT]**
- **KK:** 16 digits. Use obviously fake patterns (e.g., `7371000000000001`; `7371` is the Makassar regional prefix, which keeps the demo plausible without using real numbers).
- **CIF:** 10-digit numeric strings, obviously fake (e.g., `0012345678`). The real BRI CIF format is unknown — keep it configurable.
- All names fictional. **Never** use real customer names or numbers. Keep the "data fiktif" ribbon.

### 10.2 Entities
```ts
type Segment = 'Private' | 'Prioritas' | 'Non LNP';
type Relation = 'Pasangan' | 'Anak' | 'Orang tua' | 'Saudara' | 'Lainnya';
type CustomerStatus = 'Aktif' | 'Dormant' | 'Rekening ditutup' | 'Meninggal';
type VerifStatus = 'Terverifikasi' | 'Menunggu verifikasi';
type KKQuality = 'OK' | 'KK kosong' | 'KK konflik';
type Consent = 'Ada' | 'Belum ada' | 'Ditarik';

interface Customer {
  cif: string; name: string; segment: Segment;
  kk: string | null; kkQuality: KKQuality;
  status: CustomerStatus; birthDate: string;      // minor if < 18 at as-of date
  guardianCif?: string;                            // for minors
  pb: string; branch: string; accountOpenDate: string;
  cpsAsOf: string;                                 // ISO date
  cps: CPS;
}
interface Account {
  product: 'Tabungan'|'Giro'|'Deposito'|'Reksadana'|'SBN'|'Bancassurance';
  mask: string; balanceIDR: number; currency?: string; openDate: string;
  jointWithCifs?: string[];                        // joint account owners (other than this customer)
}
interface CPS { accounts: Account[]; fbiYtd: number; }   // totals are derived, never stored
interface FamilyLink {
  familyId: string; kk: string;
  anchorCif: string;                               // recomputed: largest-funds Private in the KK
  refreshedAt: string;                             // Family Link refresh date
  consent: { byCif: string; status: Consent; at?: string };
  members: { cif: string; relation: Relation; status: VerifStatus;
             verifiedAt?: string; endedAt?: string }[];   // endedAt set when the person moves KK
}
```
Derived values (compute in code, never hard-code): product totals, DPK, investasi, FUM per member, **family total = Σ member totals − joint-account duplicates**, anchor selection (D-03), minor flag, stale flag.

### 10.3 Required sample dataset
**Family A — "Otiv" (primary demo; consistent with deck slide "Family Customer View"; all in KK `7371000000000001`):**
| CIF | Name | Relation | Segment | Tabungan | Giro | Deposito | Reksadana | SBN | Bancassurance | Total |
|---|---|---|---|---|---|---|---|---|---|---|
| 0012345678 | **Otiv** | Anchor | Private | 4,2 M | 3,1 M | 18,5 M | 6,8 M | 4,0 M | 1,8 M | **38,4 M** |
| 0012345679 | Sari | Pasangan | Prioritas | 1,6 M | 0,3 M | 2,0 M | 0,3 M | – | – | **4,2 M** |
| 0012345680 | Raka | Anak | Non LNP | 0,45 M | – | – | 0,15 M | – | – | **0,6 M** |
| 0012345681 | Ratna | Orang tua | Prioritas | 0,9 M | – | 1,0 M | – | 0,2 M | – | **2,1 M** |
| | **Family total** | | | 7,15 M | 3,4 M | 21,5 M | 7,25 M | 4,2 M | 1,8 M | **45,3 M** |
- All relations verified, consent "Ada" by Otiv. Add plausible FBI YTD (e.g., Otiv Rp48 juta; members a few juta). Illustrative numbers; the deck notes Private average funds ≈ Rp36,8 M and Prioritas ≈ Rp1,85 M.

**Family F — two Private + joint account + minor (tests D-03, D-08, D-09, EC-03, EC-10/11, EC-16, EC-19):**
| Name | Role | Segment | Tabungan | Giro | Deposito | Reksadana | SBN | Bancassurance | Total |
|---|---|---|---|---|---|---|---|---|---|
| **Budi** | Anchor (largest) | Private | 5,0 M | 2,0 M | 30,0 M | 9,0 M | 4,0 M | 2,0 M | **52,0 M** |
| **Wati** | Pasangan | Private | 3,0 M | 1,0 M | 14,0 M | 6,0 M | 4,0 M | 2,0 M | **30,0 M** |
| **Dewi** | Anak (minor, < 18) | Non LNP | 0,5 M | – | – | 0,3 M | – | – | **0,8 M** |
- A **joint Deposito of Rp4,0 M** is included in both Budi's (30,0 M) and Wati's (14,0 M) Deposito. **Family total = 52,0 + 30,0 + 0,8 − 4,0 = Rp78,8 M**; family Deposito = 40,0 M; product totals: Tabungan 8,5 M, Giro 3,0 M, Deposito 40,0 M, Reksadana 15,3 M, SBN 8,0 M, Bancassurance 4,0 M.
- Searching with Wati's CIF must open the family from Budi (EC-04). The dev button FR-57 can swap the largest balance to show an anchor change (EC-10/11).

**Family G — member statuses (EC-13/14/15/17):** anchor **Hendra** (Private, 41,0 M); **Lina** (Pasangan, Prioritas, *Dormant*, 0,3 M); **Pak Salim** (Orang tua, Prioritas, *Meninggal – proses waris*, 3,2 M); **Tia** (Anak, Non LNP, *Rekening ditutup*, Rp0). Family total **Rp44,5 M**.

**Family B — stress test (EC-18, EC-21, EC-22, EC-30):** anchor + **7** verified members of mixed segments and relations (including one USD deposito converted to rupiah, one member with CPS as-of date older than 3 days) + **1 pending** relation that must stay hidden with the note.

**Single-purpose customers and error cases (use fictional names; keep a hint list in the dev panel):**
| Case | Purpose |
|---|---|
| **Anton** — Private, alone in his KK | Empty state A (EC-06) |
| **Lukas** — Private, only pending links | Empty state B (EC-07) |
| **Maya** — Private, links verified but consent "Belum ada"/"Ditarik" | Empty state C (EC-08) |
| **KK `…0009`** — Prioritas + Non LNP only | "Keluarga ini belum memiliki nasabah Private" (EC-05) |
| **Rina** — moved KK; old link ended | Only current KK applies (EC-02) |
| **Yoga** — CIF with empty KK | "Data KK perlu dicek" (EC-23) |
| **Zaki** — CIF with two conflicting KK | "Data KK perlu dicek" (EC-24) |
| Valid CIF + wrong KK | KK mismatch (EC-26) |
| Unknown CIF | "Nasabah tidak ditemukan" |
Optionally add ~10 more fictional Private customers (most alone in their KK, as in real data) so the search feels realistic.

### 10.4 Data source for the real feature (for realism in copy, not for the prototype)
Real relation source = **KK number stored on each CIF** (to be confirmed with Tim Data WMG). The current KK dataset only provides counts of customers per KK in three segments and **no relationship type**; relation labels (Pasangan/Anak/Orang tua) in the real system need to come from a verified attribute. In the prototype, relation labels are mock.

---

## 11. Privacy, security, compliance cues (to include in UI and notes)
- Family data = personal data. Show only **verified** relations; in production show only to the authorised PB and record access (prototype: open access, synthetic data only) (UU Pelindungan Data Pribadi, UU No. 27/2022).
- **Mask** identifiers in tables: CIF as `00•••5678`; KK as `7371••••••••0001`. Full values only in the search inputs / detail header on demand (demo may show masked everywhere except where typed).
- **Consent (owner decision D-07):** only the **anchor's** consent is required for the family to be shown; it covers minors via guardian. The UI shows a "Persetujuan nasabah: Ada / Belum ada / Ditarik" chip on the family header. ⚠ This must be reviewed by Compliance (lawful basis per person under UU PDP); the prototype must **not** claim it is compliant.
- The owner's deck states: "Integrated single page dashboard needs to be studied with data compliance." Make sure the prototype **never claims** compliance approval; include a footer note "Konsep untuk kajian IT dan Compliance".

---

## 12. Localisation & formatting rules
- UI language: **Indonesian**, everyday and short. English only for fixed product names (ProWealth, CPS, Family Customer View, Dashboard) and menu labels that already exist in English in the screenshot.
- Numbers: Indonesian locale — thousands `.`, decimals `,` (e.g., `1.764`, `28,7%`, `Rp64,86 T`). Currency shorthand: **Rp … M (miliar)**, **juta**, **T (triliun)**. In tables show full Rupiah or `Rp x,x M` consistently; provide a tooltip with the full number.
- Dates: `30 Nov 2026` (as-of dates). Current date in the project: **30 November 2026**.
- Avoid jargon in helper text; short sentences.

---

## 13. Non-functional requirements
| ID | Requirement |
|---|---|
| NFR-01 | **Tech [DEFAULT]:** React + Vite + TypeScript + Tailwind (or equivalent), static SPA, mock JSON in `/src/mock`. A single self-contained HTML build is also acceptable if it must be hosted as one file. No backend. |
| NFR-02 | Desktop-first: 1280–1920 px; usable down to 1024 px. Mobile is optional. |
| NFR-03 | Load < 2 s locally; interactions < 100 ms (except the intentional 600–900 ms "loading" simulation). |
| NFR-04 | Components are reusable: `AppShell`, `Sidebar`, `TopBar`, `PageBanner`, `CPSView`, `FamilyTree`, `MemberTable`, `FamilyPortfolio`, `SearchForm`, `Drawer`. |
| NFR-05 | Sidebar items, test families, and CPS field list are **config/data-driven**. |
| NFR-06 | Charts via a lightweight lib (Recharts/Chart.js) in BRI palette; each chart has a data table alternative. |
| NFR-07 | WCAG AA contrast where possible; keyboard-operable tabs/drawer. |
| NFR-08 | Print stylesheet for the Family Portfolio. |
| NFR-09 | No external network calls at runtime (fonts bundled or system fallback) so it works offline in a presentation room. |
| NFR-10 | Provide `README` with run/build/deploy instructions and a "Demo script" (see §15). |

---

## 13A. Presentation-mode requirements (kompre exam only)
| ID | Requirement |
|---|---|
| PM-01 | The app **opens directly on the Family Customer View page** (route `/` redirects to `/family-customer-view`), inside the ProWealth shell (sidebar and top bar visible for realism, "Family Customer View" highlighted). |
| PM-02 | **No login and no roles** (FR-50). The link works for anyone, on any machine, with no setup. |
| PM-03 | **Projector-friendly:** designed for **1920 × 1080 (16:9)**, also fine at 1366 × 768; large readable type (body ≥ 16 px, table text ≥ 14 px, KPI numbers prominent); high contrast; no tiny helper text on key moments. |
| PM-04 | **Fast demo:** the "Isi contoh Otiv" button (FR-16) is prominent; the full happy path (search → CPS → Family Linked → member CPS → Portofolio Keluarga) needs **no scrolling on the key moments** where possible. |
| PM-05 | **Reset:** a visible "Reset demo" action (and `Esc`/`R` shortcut) returns to the empty search form so the presenter can restart in one click. |
| PM-06 | **Offline-capable** (NFR-09): works with no internet in the exam room; fonts bundled or system fallback. Provide a built static folder/`index.html` plus the hosted link if available. |
| PM-07 | **Presenter safety:** synthetic data only; the "Simulasi — data fiktif" ribbon is always visible; no external calls; no console errors. |
| PM-08 | **Optional edge-case demo** (Family F joint account, Anton empty state, Wati → anchor notice) reachable with the hints list or `?dev=1`, but **not** required for the main story. |
| PM-09 | Smooth but short transitions (≤ 300 ms); the 600–900 ms "loading" after "Cari" is intentional. |

## 14. Assumptions, decisions, and open questions

### 14.1 Decisions already made (do not reopen)
- Feature name **Family Customer View**; sub-view **Family Linked**; consolidated tab **Portofolio Keluarga**. Example customer: **Otiv**.
- Anchor = Private customer (UBO); family members from Prioritas, Non LNP, and other Private customers **within one KK**.
- Synthetic data only; the simulation is shown separately from the deck.
- **All business decisions D-01 … D-16 in §8A.1** (owner interview, 30 Nov 2026).

### 14.2 Assumptions to flag in your final message
1. CPS fields are assumed (no real CPS screenshot yet).
2. Search requires both KK and CIF (KK = cross-check). Config flag `requireBothInputs` (default `true`).
3. "Family Linked" is a **tab**, not a sidebar sub-item.
4. CIF/KK formats are placeholders.
5. Defaults marked **[DEFAULT]** in §8A (tie-breaker, 3-day stale threshold, no history shown after KK change, joint accounts with outsiders not deduplicated, consent re-confirmation after anchor change).
6. Private Family Benefit logic is not part of this prototype.

### 14.3 Open items for the owner or Compliance (proceed with defaults)
| # | Item | Default |
|---|---|---|
| Q1 | Position of the new menu | Under "My Customer" |
| Q2 | Real CPS layout | Replace mock fields when a CPS screenshot is shared |
| Q3 | Hosting: online or local in the kompre room | Support both; offline-capable |
| Q4 | **Compliance review of anchor-only consent** (D-07) | Prototype shows consent chip; no compliance claim |
| Q5 | Anchor tie-breaker | Earlier account-open date, then lower CIF |
| Q6 | Consent re-confirmation after anchor change (EC-10) | Required; shows empty state C |
| Q7 | Joint account shared with a person outside the KK | Counted fully, not deduplicated |
| Q8 | Stale-data threshold | 3 days |
| Q9 | Cross-KK families (parents, married children) | Future phase |

## 15. Acceptance criteria & demo script

### 15.1 Acceptance criteria (Given / When / Then)
**Core flow**
- **AC-01 Menu:** sidebar shows Dashboard + 11 Marketing Desk features + "Family Customer View" (BARU); clicking opens the lookup page and highlights the item.
- **AC-02 Lookup success:** KK `7371000000000001` + CIF `0012345678` → after a short loading state, **"Otiv"** appears with CIF (masked), Private, "Anchor keluarga (UBO)", CPS tab, and both date stamps.
- **AC-03 Validation:** empty/malformed inputs show inline errors and no lookup runs.
- **AC-04 Errors:** unknown CIF → "Nasabah tidak ditemukan"; CIF with wrong KK → "Nomor KK tidak sesuai dengan CIF nasabah".
- **AC-05 Consistency:** for every family, **family total = Σ member totals − joint-account duplicates = Σ product totals = KPI value = tree summary = matrix total**. Family A = Rp45,3 M; Family F = Rp78,8 M; Family G = Rp44,5 M. Automated unit tests required.
- **AC-06 Family Linked (Family A):** shows **3 linked members** (4 people incl. Otiv) with relation, segment, status, total funds; each member's full CPS opens from the tree or the table.
- **AC-07 Family Portfolio:** KPIs, product breakdown, member breakdown, matrix, and the definition line are present.
- **AC-08 Privacy:** CIF/KK masked in lists and tables.
- **AC-09 Fidelity:** shell visibly matches the screenshots (sidebar, top bar, banner, card).
- **AC-10 Format:** Indonesian number formatting; simple Indonesian copy.
- **AC-11 Offline:** runs with no network.

**Business rules and edge cases (one criterion per rule)**
- **AC-12 One KK (D-01/EC-01):** only members sharing the anchor's KK appear; the one-KK footnote is visible.
- **AC-13 Anchor by funds (D-03/EC-03):** in Family F, Budi (52,0 M) is the anchor and Wati appears as a member with a Private chip. Searching Wati opens Budi's family with the notice and Wati highlighted (D-04/EC-04).
- **AC-14 KK without Private (D-06/EC-05):** KK `…0009` gives "Keluarga ini belum memiliki nasabah Private."
- **AC-15 Empty states (EC-06/07/08):** Anton → variant A, Lukas → variant B, Maya → variant C; the anchor's CPS remains visible in all three; no generic error.
- **AC-16 Unverified hidden (EC-30):** Family B hides the pending relation and shows the "menunggu verifikasi" note.
- **AC-17 Joint account (D-09/EC-19):** in Family F the joint Rp4,0 M is marked "Gabungan" in both CPS and counted once in the family total; the matrix shows the deduction line.
- **AC-18 Member statuses (D-10/EC-13–17):** Family G shows Dormant, Rekening ditutup (Rp0), and Meninggal – proses waris chips; balances count in the total; deceased and closed members are excluded from "Peluang penawaran".
- **AC-19 Minor (D-08/EC-16):** Dewi shows "Di bawah umur" and the guardian; offers read "perlu persetujuan wali".
- **AC-20 Funds only (D-11/EC-20/21):** no loan figures anywhere; USD balances converted with the footnote.
- **AC-21 Dates (D-14/EC-22):** both dates visible; a CPS older than 3 days shows "Data belum diperbarui".
- **AC-22 Data quality (D-16/EC-23/24):** Yoga and Zaki give "Data KK perlu dicek" and no family.
- **AC-23 Open access (replaces role gating):** opening the link goes straight to the Family Customer View page with no login and no role switch; every family and every member's CPS can be opened by anyone.
- **AC-24 Presentation mode (PM-01…PM-09):** starts on the Family Customer View page; "Reset demo" works; the happy path runs offline at 1920 × 1080 without scrolling on key moments; no dev controls are visible without `?dev=1`.
- **AC-25 Anchor recomputation (D-15/EC-10/11):** the dev button recomputes anchors from the dataset; after an anchor change the family shows empty state C until consent is confirmed.
- **AC-26 No cross-KK or Family Benefit (D-01/D-13):** nothing in the UI implies cross-KK relations or Family Benefit eligibility.

### 15.2 Demo script (for the kompre presentation; include in README)
1. "Ini ProWealth yang sudah kita pakai, dan ini menu baru Family Customer View." (The app already opens on this page; point to the BARU badge. Nothing needs a login.)
2. Click the menu → enter KK + CIF (use "Isi contoh Otiv") → **Cari**.
3. "Muncul nasabah **Otiv**, Private. Ini CPS Otiv — sama seperti sekarang."
4. Click **Family Linked** → "Sekarang kelihatan keluarganya: pasangan, anak, orang tua — 3 anggota sudah jadi nasabah BRI."
5. Click a member → "CPS tiap anggota bisa dibuka satu per satu."
6. Click **Portofolio Keluarga** → "Digabung jadi satu portofolio keluarga: Rp45,3 M, dari 4 orang. Peluang penawaran terlihat: produk yang belum dipakai tiap anggota."
7. (Optional edge-case demo, only if asked) Open Wati (Family F) → "Keluarga dibuka dari anchor Budi"; show the joint account counted once; show Anton → "Belum ada anggota keluarga lain" (most Private customers).
8. Close: "RM melihat satu keluarga, bukan satu nasabah saja, langsung di sistem."

---

## 16. Risks & constraints
| Risk | Mitigation |
|---|---|
| Prototype mistaken for the real system / real data | "Simulasi — data fiktif" ribbon; synthetic data only |
| CPS in the prototype differs from the real ProWealth CPS | Config-driven CPS component; flag in final message |
| **Anchor-only consent may not satisfy the PDP law** (D-07) | Compliance review item Q4; no compliance claim in UI; consent chip shows state |
| Family data is sensitive (production concern) | Prototype is open-access, so it must use **synthetic data only**; production rules (anchor's PB only, logging, masking) are documented in §8A for Q&A; privacy banner kept |
| **One-KK rule understates real families** (parents/married children on other KK) | Footnote on the tab; cross-KK listed as future phase (Q9) |
| Most Private customers have no readable family (149 of 350 in the KK file are alone) | Empty state A is a first-class state; do not treat it as an error |
| Double counting (joint accounts, duplicate CIF for one person) | D-09 dedupe; EC-25 flagged to Tim Data |
| Relation source (No. KK in CIF) not yet confirmed by Tim Data WMG; KK data has no relation type | Relation assigned at verification (D-12); do not claim feasibility |
| Stale family data (periodic refresh) after marriage/divorce/segment change | Show refresh date; anchor recomputation (D-15) |
| Visual mismatch with ProWealth | Sample colours/sizes from screenshots; side-by-side check (AC-09) |
| Scope creep (benefits, BC ratio, family office, cross-KK, loans) | Keep out of scope (§5.3) |

## 17. Appendix A — Project working rules (from the owner's preferences)
- Everything the owner reads: **simple, everyday Indonesian**; short; no long-winded text.
- **Never overwrite old files** — always create a **new version** (e.g., `…_v2`).
- Use the official BRI template look (blue/white palette, Danantara logo top-left, BRI logo top-right for slides). For the website, apply the same palette and Inter font.
- Use **valid, credible, ≥ 2026 data** for any external claim; flag caveats honestly instead of hiding them.
- Deck max **10 slides**.
- **Wireframes are intentionally not part of this PRD**; full UI design belongs to the implementing agent.
- Be upfront about assumptions and data limitations.

## 18. Appendix B — Existing project artefacts (for reference; do not edit)
| Artefact | Notes |
|---|---|
| `Private_Family_Tree_Pitch_Deck_Fauzan_v2_IDN.pptx` | Owner-edited deck + Indonesia UHNWI slide as slide 2 (11 slides; needs trimming to 10) |
| `Private_Family_Tree_Pitch_Deck_v3.pptx` | Earlier full draft generated by the assistant |
| `Slide5_Komposisi_Keluarga_Terbaca.pptx` | Family composition from KK data (149 / 38 / 85 / 60 / 18) |
| `Slide_Konteks_Indonesia_UHNWI.pptx` | UHNWI Indonesia slide |
| `Data_KK_dan_CPA.xlsx` | Source data (KK 16 Nov; CPA 31 Okt; BC Ratio) |
| Claude Doc "Draft Final Topik Kompre: Optimalizing Private Family Tree" | Needs alignment with the latest deck |

## 19. Appendix C — Deck slide texts the website must stay consistent with
- **Design: Family Customer View** — bar "ProWealth | Customer Portfolio Statement (CPS) | Family Customer View [BARU]". Left: "Sekarang: CPS per individu — Nasabah Private A (UBO) → CPS individu; ? ? ? — Keluarga tidak terlihat. Satu nasabah, satu CPS." Right: "Usulan: Family Customer View — tabs *Profil UBO | Linked Family | Portofolio Keluarga*; tree: Nasabah Private (UBO) → Pasangan (Prioritas), Anak (Non LNP), Orang tua (Prioritas); 'Portofolio keluarga = CPS UBO + CPS semua anggota, dalam satu layar'; 'RM langsung melihat jumlah dan daftar anggota keluarga yang sudah jadi nasabah BRI.'"
  - *Note:* the deck mentions a tab **"Profil UBO"**; this PRD maps it to the **identity header + CPS tab**. If the agent prefers literal consistency, add a fourth tab or rename tab 1 to "Profil & CPS" **[DEFAULT: keep header + CPS tab]**.
  - *Note:* the deck's tree shows "Orang tua" as a member. Under rule D-01 (one KK only) a parent appears **only if on the same KK** as the anchor. Keep the demo family (Family A) as in the deck, but never imply cross-KK linking.
- **Implementation:** 1 Mock-up (simulasi single page Family Customer View) → 2 Validasi (uji coba family link atribut) → 3 Integrasi (menu tetap di ProWealth, setelah disetujui TI dan Compliance). KPIs: % Private customers with Linked Family; number of family members linked to UBO; time for PB to view/prepare family portfolio.
- **Risks (deck):** family data is personal data → consent, authorised RM only; wrong relation recorded → KK verification and sampling; relation source unclear (No. KK in CIF) → confirm with Tim Data WMG.

## 20. Appendix D — Hand-off checklist for the agent
1. Read §0, §6, §8, §8A (business rules and edge cases), §10, §13A (presentation mode) first.
2. Reproduce the shell from the screenshots; add the menu.
3. Build the lookup → result → tabs → drawer → portfolio flow with the mock dataset.
4. Implement unit tests for AC-05 (sums incl. joint-account dedupe), AC-04 (errors), AC-13 (anchor by funds), AC-17 (joint account), and every edge case in §8A.2.
   - Do **not** build login, roles, or access-denied screens (out of scope).
5. Verify visually against the screenshots (AC-09).
6. Write `README` with run/build and the demo script.
7. In the final message to the owner (in simple Indonesian, short): what was built, the link/file, the **assumptions from §14.2**, and **one natural next step** (e.g., send a real CPS screenshot to replace the mock CPS).
