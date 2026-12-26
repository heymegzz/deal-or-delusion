from collections import defaultdict, deque
from pathlib import Path
from time import monotonic
from threading import Lock
import os
from concurrent.futures import ThreadPoolExecutor
from fastapi import FastAPI, HTTPException, Request as HTTPRequest
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from engine import Request, run

import json

pools = {c["id"]: c["pool"] for c in json.loads(Path("cases.json").read_text())}
app = FastAPI()
limits = defaultdict(deque)
lock = Lock()


def enabled():
    return bool(os.getenv("LLM_URL") and os.getenv("LLM_MODEL"))


@app.get("/api/status")
def status():
    return {"live": enabled(), "results": Path("live.json").exists()}


@app.post("/api/compare")
def compare(req: Request, request: HTTPRequest):
    if req.live and not enabled():
        raise HTTPException(503, "Live inference unavailable")
    now = monotonic()
    with lock:
        for key in list(limits):
            if limits[key][-1] < now - 60:
                del limits[key]
        for key, cap in [
            (("client", request.client.host, req.live), 4 if req.live else 120),
            (("all", req.live), 12 if req.live else 600),
        ]:
            queue = limits[key]
            while queue and queue[0] < now - 60:
                queue.popleft()
            if len(queue) >= cap:
                raise HTTPException(429, "Try again in a minute")
            queue.append(now)
    try:
        with ThreadPoolExecutor(2) as executor:
            return list(
                executor.map(
                    lambda agent: run(req, agent, pools.get(req.scenario)), "AB"
                )
            )
    except ValueError as exc:
        if not req.live:
            raise HTTPException(422, "Check numeric constraints")
        raise HTTPException(502, "Provider returned an invalid tool call") from exc
    except Exception as exc:
        raise HTTPException(502, "Unable to complete comparison") from exc


@app.get("/data/{filename}")
def data(filename: str):
    if (
        filename
        not in [
            "offline.json",
            "offline.csv",
            "live.json",
            "live.csv",
            "offers.json",
            "cases.json",
        ]
        or not Path(filename).exists()
    ):
        raise HTTPException(404)
    return FileResponse(filename)


app.mount("/assets", StaticFiles(directory="dist/assets", check_dir=False))


@app.get("/")
@app.get("/{page}")
def index(page: str = ""):
    if page not in (
        "",
        "playground",
        "benchmarks",
        "methodology",
        "counterfactual",
        "about",
        "failures",
    ):
        raise HTTPException(404)
    return FileResponse("dist/index.html")
