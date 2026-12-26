# Deal or Delusion?

Can AI shopping agents actually find the best deal?

[Live application](https://deal-or-delusion.onrender.com) · [Try the experiment](https://deal-or-delusion.onrender.com/playground) · [Benchmark dashboard](https://deal-or-delusion.onrender.com/benchmarks) · [Failure explorer](https://deal-or-delusion.onrender.com/failures)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/heymegzz/deal-or-delusion)

Compare a price sorter with a checkout-aware shopping policy. Try a phone search, answer the card question and inspect how the selected shop changes. Reopen a benchmark failure with exactly the same candidate set.

![Experiment](screenshots/home-1440.png)

## Run offline

Use Python 3.14, Node 24 and a shell at the repository root. No API account required.

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm ci
npm run build
python -m uvicorn main:app --port 8000
```

Visit http://127.0.0.1:8000. FastAPI serves the compiled React client, route fallbacks, /docs and /api/compare. Rebuild after changing JSX or styles. On Windows use .venv\Scripts\activate.

## Reproduce and validate

```sh
python generate.py
python benchmark.py
python -m pytest -q
npx playwright install chromium
CI=1 npm test
```

Playwright starts a local server on 8123 and captures both widths under screenshots. Without CI it uses installed Google Chrome. The Python suite validates fixtures and compares all 480 offline decisions against the checked-in run, ignoring timings. Run tests against committed results before refreshing the snapshot to catch regressions. Git tracks the fixtures, offline.json and offline.csv so restarts and redeployments preserve results. Regeneration updates timings.

## Held-out results, version 1

| Offline metric | Baseline | Context-aware |
|---|---:|---:|
| Exact successes | 16/160 | 157/160 |
| Constraint violations | 34/160 | 0/160 |
| Inaccurate quotes | 144/145 | 0/130 |
| Absolute quote error per pick | ₹3,099 | ₹0 |
| Correct abstention decisions | 150/160 | 160/160 |
| Required questions asked | 0/5 | 5/5 |

The paired difference was 88.1 percentage points. A query-level paired bootstrap with 5,000 draws gave a descriptive 95% interval of 82.5 to 93.1 points. Queries share templates and products. The checkout policy encodes the benchmark rules. This is a policy comparison on fictional offers. Model quality and real savings are unmeasured. See [project context](PROJECT_CONTEXT.md), [limitations](LIMITATIONS.md) and the dashboard for definitions and denominators. Offline token and provider costs are unavailable.

## Optional live tools

Configure server environment variables using .env.example as a guide. The server reads the environment directly. LLM_URL is the complete HTTPS Chat Completions URL, LLM_MODEL must support forced function calls and LLM_KEY is the server credential. Loopback HTTP is supported for a local provider. Model input consists of query text, extraction instructions and schema. Choose live mode only for text appropriate to send. Links encode the scenario and open in offline mode.

Each comparison issues two independent tool calls. One transport retry is allowed per call with a 12 second HTTP timeout. Tools run locally. Configure INPUT_USD and OUTPUT_USD per million tokens to enable estimates. Use a capped provider account. Public live inference is limited to four comparisons per client and twelve overall in a rolling minute per process. Behind a proxy, clients may share the same limit. Use an authenticated gateway and persistent quotas for multi-worker installations.

`python benchmark.py --live` issues up to 480 model calls before retries. Configure the environment first. Review live.json and live.csv, then commit the artifacts and redeploy to enable the run selector. Failed attempts count against success. Current provider verification uses a schema fixture in pytest. No provider measurements are included.

## Deploy

Publish these files at repository root. In Render select New → Blueprint, connect the repository, review render.yaml, choose the free plan and apply. Alternatively create one Web Service with Docker, the main branch and the free instance. Leave environment variables empty for deterministic operation. Check /api/status and /playground after the build. For a local container use `docker build -t deals .` then `docker run --rm -p 8000:8000 deals`.

## Sources and design decisions

- [Save8](https://www.save8.ai/) and the [role](https://wellfound.com/jobs/5381560-agent-developer-intern-researcher) motivated product comparisons and evaluation of changes. This independent project uses synthetic offers.
- [WebShop](https://arxiv.org/abs/2207.01206) motivated grounded shopping tasks with compositional constraints. This experiment supplies a fixed shelf instead of navigating real websites.
- [ReAct](https://arxiv.org/abs/2210.03629) inspired observable actions. Only tool inputs, outcomes and timing appear in the interface.
- [Dense Passage Retrieval](https://arxiv.org/abs/2004.04906) informed the retrieval choice. At this scale a full category scan preserves constraint recall without an embedding index.
- [Function calling](https://platform.openai.com/docs/guides/function-calling) informed tool schemas and local execution. [FastAPI](https://fastapi.tiangolo.com/) informed request validation. [Render Docker](https://render.com/docs/docker) informed the single-service build.
