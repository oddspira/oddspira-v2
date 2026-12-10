# Oddspira Official Video, Script & Voiceover Guidelines (`video-guidelines.md`)

This permanent configuration file governs all short-form (`9:16` Shorts / Reels / TikTok) and long-form (`16:9` YouTube) video, script, voiceover, and metadata generation across the Oddspira platform (`https://oddspira.com`).

---

## 1. CHANNEL IDENTITY & CORE POSITIONING

- **Channel**: `@Oddspira` (`oddspira.com`) — English-language quantitative football analytics channel.
- **Core Positioning**: *"Oddspira replaces football guesswork with mathematical probabilities, verified stats, and full transparency."*
- **Primary Markets**:
  1. `1st Half Goal` (HT Over 0.5 Goals)
  2. `Over 9.5 Corners`
  3. `Over 2.5 Goals` & `BTTS Yes`
  4. `Match Odds / No-Vig Fair Prices` (Shin No-Vig fair probabilities & +EV detection)

---

## 2. STRICT DATA GROUNDING (NO HALLUCINATIONS)

- **NEVER** invent fake football matches, fake scores, or fake odds.
- For **Radar (`S1`)**, **Recap (`S2`)**, **Dropping Odds (`S4`)**, and **Platform Walkthrough (`L1`/`L2`)** videos, pull **ONLY** real records, tables, and screenshots from the live Oddspira app state/database (`/api/football/radar-48h`, `/api/football/live-feed`, and verified settlement logs).
- For **conceptual math tutorials (`S3` / `L1` examples)**, use clearly labeled neutral examples (e.g., `"Team A vs. Team B"`, `"Sequence A vs. Sequence B"`, or coin-flip math).

---

## 3. TONE, VOICE & PRONUNCIATION

- **Tone**: Calm, objective, institutional quantitative analyst. Zero hype, zero shouting, zero artificial urgency.
- **Primary Voiceover Engine**: Official British Studio Commentator (`en_uk_003`) at **100% natural `1.00x` speaker tempo** (never artificially sped up).
- **Banned Words**:
  - **NEVER** use: `"guaranteed"`, `"lock"`, `"sure win"`, `"100%"` (as a certainty claim), `"easy money"`, or `"bet now"`.
  - Always frame outputs as **model probabilities**, **historical frequencies**, and **fair Shin No-Vig prices**.
- **Pronunciation & Pacing Rules (TTS Phonetic Normalization)**:
  - `Oddspira` -> `"Odd-SPEE-rah"` (whilst keeping `oddspira.com` visually on screen)
  - `Poisson` -> `"Pwah-SAHN"`
  - `Dixon-Coles` -> `"DIK-sun Kohlz"`
  - `Shin No-Vig` -> `"Shin Noh-Vig"`
  - `xPnL` -> `"expected P and L"`
  - **Pacing Pause Rule**: Add `0.3s` pauses before key percentages and quantitative verdicts.

---

## 4. VISUAL SYSTEM (NEON GRID) & CAPTIONS (SYNCED WITH `editing-laws.md`)

- **Official Neon Grid Palette**:
  - **Background**: `#08131A` (Deep Quantitative Slate)
  - **Emerald**: `#2EE59D` (`+EV`, model value, verified hits, active streak nodes)
  - **Amber**: `#F5B942` (thresholds, `"Price check needed"`, data traps, variance misses)
  - **Crisp White**: `#F8FAFC` (primary text & tabular numerals)
- **Mobile Readability & Caption Split (`editing-laws.md` Sync)**:
  - Use tabular numerals (`tabular-nums`), rendering Hero Numbers (`80%`, `9/10`, `2.05`, `+EV`) 2–3x larger with smooth count-up animation.
  - Keep on-screen thesis labels concise (**3–6 words max per card**).
  - **`9:16` Shorts Captions**: Burned-in synced English captions (`2–4 words per line`, crisp white `#F8FAFC` text with `#2EE59D` emerald keyword highlights) placed strictly inside the YouTube Shorts Safe Zone (12%–72% vertical height, left 82% horizontal width).
  - **`16:9` Long-form Captions**: **DO NOT** burn in full word-for-word subtitles (rely on YouTube CC; render **ONLY** bold 3–6 word thesis overlays and hero numbers).
- **Pacing Rule (`editing-laws.md` Sync)**:
  - **ZERO intros**: Never start with *"Hi guys"* or *"Welcome back"*. Hook immediately at `0:00`.
  - **`9:16` Shorts**: Visual beat/event every **`1.5–2.5s`** with continuous micro-motion (count-up numbers, glowing `1..10` sequence nodes, bezier curves, subtle `1.00x -> 1.06x` drift).
  - **`16:9` Long-form**: Mandatory visual state change every **`4–5s`** during the first 3 minutes (`0:00–3:00`), and every **`8–12s`** after `3:00` (never leave a frame static for `>5s` in the first 3 minutes).

---

## 5. THE 4 ODDSPIRA SIGNATURE MECHANICS

1. **"The Oddspira Filter"**:
   - Visually switch raw streaks/odds (amber `#F5B942`) through Bivariate Poisson / Dixon-Coles + Shin No-Vig math into true probability (emerald `#2EE59D`) or flag as a **Data Trap**.
2. **"The 24h Receipt Stamp"**:
   - Display yesterday's verified FT score badge (e.g., `Last 24h Verified: 4/5 FT`) in Radar Shorts (`S1`), and a **"P&L vs. xPnL Reality Check"** block in Long-form videos (`L1`/`L2`).
3. **"The 10-Second Quant Dilemma"**:
   - Open Long-form videos at `0:00` with two contrasting stats/matches on screen asking which is `+EV` and which is a data trap.
4. **"The Quant Verdict Card"**:
   - End every Long-form video with a 3-row Neon Grid summary card:
     - **Row 1**: Signal / Metric
     - **Row 2**: Threshold / No-Vig Condition
     - **Row 3**: Risk / Kelly Rule

---

## 6. EXACT FORMAT BLUEPRINTS

### `[S1]` 48-Hour Quick Radar (`9:16`, `35–40s`)
- **`0:00–0:03`**: 5 streak cards (`9/10`, `10/10`) + `Next 48h Radar` badge + `Last 24h Verified` receipt stamp + immediate hook.
- **`0:03–0:28`**: 5 matches (~5s each) showing Match + Market, Last-10 Streak, and Model Probability (`%`). **Always flag at least 1 of the 5 in amber `#F5B942` (`"Price check needed"`)** for anti-hype honesty.
- **`0:28–0:35`**: Full 1–5 cheat-sheet screen for pausing + reminder to check fair No-Vig price.
- **`0:35–0:40`**: Keep the clean 1–5 cheat-sheet list visible through the final `2–3s` CTA window paired with a compact `oddspira.com` bar + reminder to check back tomorrow for the 24h verified recap (encourages pausing/replays; zero dead ending frames).

### `[S2]` Daily Verified Recap (`9:16`, `30–36s`)
- **`0:00–0:03`**: Big FT counter (`X/5 HIT | XX% FT`). *"Every hit, every miss, zero excuses."*
- **`0:03–0:22`**: Review yesterday's radar picks against FT scores (`#2EE59D` hits, `#F5B942` misses with brief xG/variance note).
- **`0:22–0:30`**: Calm 1-sentence variance takeaway.
- **`0:30–0:36`**: CTA to transparent log and today's radar on `oddspira.com`.

### `[S3]` 30-Second Football Math (`9:16`, `30–35s`)
- **`0:00–0:04`**: Bold counter-intuitive hook text (e.g., `8/10 HIT RATE ≠ 8-GAME STREAK`).
- **`0:04–0:18`**: 2-step Neon Grid visual explanation (cuts every `1.5–2.0s`).
- **`0:18–0:28`**: Concrete numerical comparison (e.g., probability vs. odds price).
- **`0:28–0:35`**: 1 golden rule + CTA to `oddspira.com`.

### `[S4]` Dropping Odds & Market Alert (`9:16`, `30–35s`)
- **`0:00–0:03`**: Animated odds drop line (e.g., `2.15 -> 1.82`) + value vs. trap question.
- **`0:03–0:18`**: Compare implied Shin No-Vig probability against Oddspira model probability.
- **`0:18–0:28`**: Clear verdict (`#2EE59D` value remains vs. `#F5B942` value gone).
- **`0:28–0:35`**: CTA to live Dropping Odds tracker on `oddspira.com`.

### `[L1]` The Quant Proof (`16:9`, `8–12m` — Models, No-Vig, Bankroll, Audits)
- **`0:00–0:45`**: 10-Second Quant Dilemma & Myth-Buster + clear video promise.
- **`0:45–3:00`**: Simple "napkin math" example.
- **`3:00–4:30`**: Counter-intuitive twist (why naive stats/raw goals fail).
- **`4:30–8:30`**: Live `oddspira.com` UI walkthrough (`1` `#2EE59D` valid signal + `1` `#F5B942` rejected trap).
- **`8:30–10:30`**: Variance, sample size & P&L vs. xPnL / Kelly reality check.
- **`10:30–11:30`**: The Quant Verdict Card + calm CTA to specific `oddspira.com` module.

### `[L2]` The Data Trap & Deep Dive (`16:9`, `8–12m` — Teams, Leagues, Data Literacy, Walkthroughs)
- **`0:00–0:45`**: Interactive `0:00` data test hook.
- **`0:45–3:00`**: Macro sample & league/team context.
- **`3:00–8:00`**: 3–5 numbered chapters (*"Illusion -> Data Reality -> Market Price Impact"*).
- **`8:00–10:00`**: 60-second `oddspira.com` workflow demonstration.
- **`10:00–11:00`**: The Quant Verdict Card checklist + comment prompt + CTA to `oddspira.com`.

---

## 7. YOUTUBE PUBLISHING METADATA (SYNCED WITH `thumbnail-title-laws.md`)

Whenever generating a video, always output:
1. **Clean, Non-Clickbait YouTube Title (`thumbnail-title-laws.md` Enforced)**:
   - **Strict Length**: **`38–60` characters max** for `16:9` Long-form and **`30–55` characters max** for `9:16` Shorts (prevents mobile truncation; automatically compresses longer working titles while preserving curiosity and clarity).
   - **Wide Hook + 1 Approved Title Amplifier**: Write for broad football fans first using **max ONE** recognizable math term (`Poisson`, `xG`, `No-Vig`, `Kelly`, or `P&L`) and **ONE** approved Title Amplifier (*Curiosity/Myth-Buster*, *System/Step-by-Step*, *Experiment/Audit*, *Timeliness*, *Beginner/Point A*, *Key Takeaways*, or *Process/Time-Saver*).
   - **Anti-Hype Lock**: Never use `"guaranteed"`, `"lock"`, `"sure win"`, `"100%"`, `"easy money"`, or `"get rich"`.
   - **Zero Duplication with Thumbnail**: The 2–4 word thumbnail overlay (`[T1]`–`[T4]`) must never repeat the title text; it shows the numerical conflict or visual contrast that complements the title.
2. **YouTube Description (Technical SEO in First 2 Lines + Direct Module CTA)**:
   - Place full technical SEO terms (**`Bivariate Poisson`**, **`Dixon-Coles`**, **`Shin No-Vig`**) inside the **first 2 lines** of the YouTube Description so search indexing stays 100% intact while titles stay crisp and mobile-readable.
   - Include a direct CTA link to the exact `oddspira.com` module shown.
3. **Timestamped Chapters** (for Long-form videos and structured Shorts).
