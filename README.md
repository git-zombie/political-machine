# Policy Arena

"SaltyBets, but for policy." Ten recurring animal judges — each standing for one value dimension — score a policy proposal 0–10, blind and independently. The pair with the most *direct* disagreement (competing claims about the same fact, not just far-apart scores) debates it. Viewers set their own value weights with sliders and get a personalized aggregate score.

This repo is the **interim public hub**: plain static HTML/CSS/JS, no build step, hosted on GitHub Pages. See [Limits of this setup](#limits-of-this-setup).

## Run it locally

Pages load their data with `fetch()`, so open the site through a server rather than double-clicking the HTML (a friendly error explains this if you do).

```bash
node serve.js          # → http://localhost:8750   (or: node serve.js 9000)
```

No dependencies to install. Any static server works (`python -m http.server`, `npx serve`, …).

## Structure

```
index.html                  Landing page: pitch, how it works, episode list, the cast
episodes/
  01-ubi/index.html         One thin page shell per episode (≈15 lines, no content)
assets/
  css/arena.css             Shared theme + all components
  js/common.js              Shared helpers (DOM builder, JSON loader, error display)
  js/home.js                Renders the episode list + cast on the landing page
  js/episode.js             Renders an episode: judge panel, weight sliders, presets, debate
data/
  cast.json                 The 10 judges (id, animal, dimension) + weight presets — same every episode
  season1.json              Season episode list: id, number, status (live|upcoming), title, summary
  episodes/01-ubi.json      One file per episode: policy, 10 scores + rationales, debate
serve.js                    Zero-dependency local static server
.nojekyll                   Tells GitHub Pages to serve files as-is
```

All internal links and asset paths are **relative**, so the site works both at the root of a domain and under a project path like `https://<user>.github.io/policy-arena/`.

## Add an episode

Say Episode 2 (`02-school-choice`) is ready:

1. **Write the data** — copy `data/episodes/01-ubi.json` to `data/episodes/02-school-choice.json` and replace the content:
   - `scores` needs an entry for **every** judge id in `data/cast.json` (`liberty`, `opp`, `out`, `eff`, `fiscal`, `sec`, `env`, `coh`, `power`, `enf`), each with `score` (0–10) and `rationale`.
   - `debate.pair` is the two judge ids who clash; the first is drawn on the left, the second on the right. `debate.turns` is the transcript, each turn `{ "judge": "<id>", "text": "…" }`.
   - Text is plain; `**double asterisks**` render bold in `debate.intro`.
2. **Add the page shell** — copy `episodes/01-ubi/` to `episodes/02-school-choice/` and edit only:
   - `data-episode="…"` on `<body>` (must equal the data file name and the folder name),
   - the static `<title>`, `description` and `og:*` tags (link previews don't run JS).
3. **Publish it on the landing page** — in `data/season1.json`, set that episode's `"status"` to `"live"` (it's already listed as `upcoming`). Add a `note` for a short flourish like `"Finale · Owl vs Lion rematch"`.
4. Check it locally, commit, push. Pages redeploys on push.

The score math (in `episode.js`): a positive weight counts the judge's score as-is ("I want this dimension high"), a negative weight flips it (`10 − score`, "I want it low"), zero ignores the judge; the aggregate is the weight-normalized average, or the plain average when all weights are zero.

## Deploy (GitHub Pages)

Repo → Settings → Pages → *Deploy from a branch* → `main` / `(root)`. No workflow needed.

## Limits of this setup

Static Pages is only the **interim hub**. The long-term plan needs things a static host can't do:

- user accounts,
- a value profile that follows the viewer across devices (today the slider weights are saved only in that browser, via `localStorage` key `policyArena.valueProfile.v1`, and shared across all episodes; *Reset sliders* clears them),
- aggregate analytics — where people's values land, which rationales resonate.

That means a real backend. The stack is **still undecided** — Next.js + Supabase (managed Postgres + auth) vs Next.js + Prisma + Postgres. Nothing here assumes either; the JSON data shapes are deliberately API-shaped so episodes can later be served from a database.

## Notes on content

- The judges are AI agents; the site says so. Scores and rationales are generated, not expert opinion.
- Judges score independently with no visibility into each other's output (avoids anchoring). Dimensions are neutral spectra — a high or low score isn't inherently good.
- The Episode 1 debate pair was chosen by score spread (the pilot's rule); later episodes pair by most direct disagreement.
