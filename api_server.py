"""
Passing Networks - pure API backend.

Serves the analysis pipeline over HTTP for the Next.js frontend:
passing networks, centrality algorithms, tactical maps (25-zone heatmaps,
sonars, zone flow), the match timeline and the verdict.

Endpoints:
  POST /api/predict  — all analysis commands
  POST /api/upload   — CSV / Excel match upload

Run:
    pip install -r requirements.txt
    python api_server.py
    # Open the Next.js frontend at http://localhost:3000
"""

import os
import sys
import json
import re
import time
import io
import base64

os.chdir(os.path.dirname(os.path.abspath(__file__)))

from contextlib import asynccontextmanager, redirect_stdout

from fastapi import FastAPI, Request
from fastapi.responses import Response
import uvicorn
import pandas as pd

import predict_server as engine


def _clean(o):
    """Recursively turn NaN / Infinity floats into null so the JSON is valid
    for the browser's JSON.parse (NaN/Infinity are not legal JSON tokens)."""
    if isinstance(o, float):
        return None if (o != o or o == float("inf") or o == float("-inf")) else o
    if isinstance(o, dict):
        return {k: _clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_clean(v) for v in o]
    return o


@asynccontextmanager
async def lifespan(app):
    n = engine.load_data()
    bar = "=" * 56
    print(f"\n  {bar}\n   Passing Networks API ready ({n} matches).\n"
          f"   Frontend: http://localhost:3000   API: http://localhost:8000\n"
          f"  {bar}\n", flush=True)
    yield


app = FastAPI(title="Passing Networks API", lifespan=lifespan)


@app.post("/api/predict")
async def predict(req: Request):
    """One endpoint for the whole pipeline. The browser posts a command such as
    {command: 'network', match_date: '2019-06-01', team: 'Liverpool'} and gets
    that module's result. Valid commands: matches, teams, network, insights,
    tactical, tactical_map, zone_directions, zone_connections, timeline, goals,
    shots, compare, player, health."""
    cmd = await req.json()
    # Route the engine's own prints to stderr so the HTTP response is clean JSON.
    with redirect_stdout(sys.stderr):
        result = engine.handle_command(cmd)
    body = json.dumps(_clean(result), default=str)
    return Response(content=body, media_type="application/json")


def _json(obj):
    return Response(json.dumps(_clean(obj), default=str), media_type="application/json")


