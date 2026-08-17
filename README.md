<h1 align="center">Passing Networks Studio</h1>

<p align="center"><em>A visual analytics framework for tactical opposition assessment in football: from raw event data to a full match report.</em></p>

<p align="center">
  <a href="https://www.python.org/"><img alt="Python" src="https://img.shields.io/badge/Python-3-blue?style=flat-square&logo=python&logoColor=white"/></a>
  <a href="https://fastapi.tiangolo.com/"><img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white"/></a>
  <a href="https://pandas.pydata.org/"><img alt="pandas" src="https://img.shields.io/badge/pandas-150458?style=flat-square&logo=pandas&logoColor=white"/></a>
  <a href="https://numpy.org/"><img alt="NumPy" src="https://img.shields.io/badge/NumPy-013243?style=flat-square&logo=numpy&logoColor=white"/></a>
</p>
<p align="center">
  <a href="https://nextjs.org/"><img alt="Next.js 16" src="https://img.shields.io/badge/Next.js%2016-000000?style=flat-square&logo=nextdotjs&logoColor=white"/></a>
  <a href="https://react.dev/"><img alt="React 19" src="https://img.shields.io/badge/React%2019-61DAFB?style=flat-square&logo=react&logoColor=black"/></a>
  <a href="https://www.typescriptlang.org/"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white"/></a>
  <a href="https://tailwindcss.com/"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS%204-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white"/></a>
  <a href="https://ui.shadcn.com/"><img alt="shadcn/ui" src="https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square&logo=shadcnui&logoColor=white"/></a>
</p>
<p align="center">
  <img alt="StatsBomb open data" src="https://img.shields.io/badge/Data-StatsBomb%20Open%20Data-1e1e1e?style=flat-square"/>
  <img alt="31 matches" src="https://img.shields.io/badge/matches-31-1e1e1e?style=flat-square"/>
  <img alt="110,080 events" src="https://img.shields.io/badge/events-110%2C080-1e1e1e?style=flat-square"/>
</p>

<p align="center">
  <img src="assets/network.png" alt="The passing-network step in the app: Real Madrid vs Liverpool, 2018 UEFA Champions League final" width="900"/>
</p>

---

## What it does

Build and analyse a complete passing network from real match event data, end to end, through six steps: network, centrality, tactical maps, the match story, and a printable report.

- **Passing networks**: both teams' pass matrices drawn on the pitch, with density, hub involvement and weighted edges
- **Centrality from scratch**: degree, betweenness, eigenvector and clustering, plus the **Grund centralisation index** and a **weakest-link** (the man to press) module, all hand-rolled in pure Python with no graph libraries
- **Territorial analysis**: PPDA, field tilt, team shape, pass directions, 25-zone maps and zone-to-zone flow
- **Match story**: a five-minute timeline, momentum swings, goal build-up xT trails and shot maps
- **Automated verdict**: a justice score and a readable tactical narrative generated from the very same data
- **Bring your own match**: upload any StatsBomb-format CSV or multi-sheet XLSX and run the whole pipeline on it

## Run it

The project has two parts: the FastAPI backend that runs the analysis, and the
Next.js frontend that renders it. Start them in two terminals, backend first.

```bash
# Terminal 1: backend (analysis engine + API on http://localhost:8000)
pip install -r requirements.txt
python api_server.py
```

```bash
# Terminal 2: frontend (browser UI on http://localhost:3000)
cd frontend
npm install
npm run dev
```

Then open **http://localhost:3000** in your browser. The frontend proxies
`/api/*` to the backend on port 8000 automatically, so there is nothing else
to configure.

First start takes ~20 seconds while the backend loads the 31 matches from the
Excel datasets; after that it is instant. The backend console prints its link
when ready.

## The six steps

1. **Load**: pick one of 31 real matches (the 2018 and 2019 Champions League
   finals, plus Euro 2024, World Cup 2022, Copa America 2024, the 2023 Women's
   World Cup and AFCON 2023).
2. **Network**: both teams' passing networks on the pitch, with density, the
   hub, and a per-player table.
3. **Centrality**: betweenness / eigenvector / clustering, Grund
   centralisation, and the weakest link (the man to press) for each team.
4. **Tactical**: 25-zone passing map, direction sonar, zone flow, PPDA, field
   tilt and team shape.
5. **Match Story**: the 5-minute timeline coloured by who led, the match
   verdict (justice score), goal build-up xT trails, and the shot maps.
6. **Report**: a print-ready summary; the Print button saves it as a PDF.

## Add your own match

Use the **Upload** control in the top bar to add StatsBomb-format event data.
A single `.csv` adds one match; a multi-sheet Excel workbook (`.xlsx`) adds
**every sheet as its own match**, all at once (a workbook with ten matches
gives you ten new entries in the dropdown). The new matches appear in the match
list like any of the built-ins.

The minimum required columns are `team_name`, `event_type` and `minute`; the
rest of the StatsBomb schema (player names, pass recipients, locations,
`xt_added`, ...) unlock the full analysis. If a file has no `xt_added` column it
is filled with 0, so the timeline and verdict still run. The Load step lists the
exact columns the bundled matches use as a reference.

## What's in the box

| File | Purpose |
|------|---------|
| `frontend/` | Next.js app: the browser UI (React, Tailwind, shadcn/ui). Proxies `/api/*` to the backend. |
| `api_server.py` | FastAPI backend: loads the 31 matches and exposes the engine over HTTP. |
| `predict_server.py` | The engine: all fourteen analysis modules. |
| `main.html`, `style.css`, `script.js` | The original standalone browser UI (superseded by the Next.js frontend). |
| `champions_league_finals_with_xt.xlsx` | The two CL finals, xT pre-computed. |
| `additional_matches_with_xt.xlsx` | 29 more matches, xT pre-computed. |
| `requirements.txt` | fastapi, uvicorn, pandas, numpy, openpyxl. |
| `CODE_EXPLAINED.pdf` | `api_server.py` explained, plus a tour of the engine's modules. |

## The fourteen modules

Network construction, basic metrics, degree / betweenness / eigenvector /
clustering centrality, Grund centralisation, weakest link, PPDA, field tilt,
team shape, pass sequences, timeline & momentum, and the match verdict +
narrative. They all live in `predict_server.py`; `api_server.py` just loads the
data once and exposes each as a command over `POST /api/predict`.

## Under the hood

The browser posts a single endpoint for everything, for example:

```
POST /api/predict
{ "command": "network", "match_date": "2019-06-01", "team": "Liverpool" }
```

Valid commands: `matches`, `teams`, `network`, `insights`, `tactical`,
`tactical_map`, `zone_directions`, `zone_connections`, `timeline`, `goals`,
`shots`, `compare`. The data is real StatsBomb event data with an `xt` column
already computed for every action.
