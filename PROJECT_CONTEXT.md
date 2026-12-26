# Deal or Delusion? · Project context

## Research question

What breaks when a shopper relies on the lowest advertised price? Two policies face identical queries, profiles and candidate shelves. Synthetic Indian stores let us change a benefit without changing inventory or spending money.

## Architecture

```mermaid
flowchart TD
 UI[React playground] --> API[FastAPI validation and quotas]
 API --> Extract[Offline rules or validated model tool call]
 Extract --> Search[Category and capacity filters]
 Search --> A[In-stock advertised price ranking]
 Search --> B[Eligibility and counterfactual comparison]
 Inventory[offers.json] --> Search
 Cases[cases.json] --> Runner[benchmark.py]
 Runner --> Extract
 Cases --> Oracle[Independent discount enumeration]
 Inventory --> Oracle
 A --> Judge[Compare action, listing and price]
 B --> Judge
 Oracle --> Judge
 Judge --> Files[Versioned JSON and CSV]
 Files --> Dashboard[Recharts, filters and replay]
```

React and Vite serve seven routes through one FastAPI process. Versioned files avoid a database and preserve runs through cold starts. Each policy receives only query, context and the pool of listing IDs. The same annotated constraints are never passed as model input. The oracle separately uses annotations and inventory to construct feasible price tables.

## Dataset and algorithms

Seed 813 creates 24 products in each of five categories. Each has three store listings, with model-level specifications and listing-level terms. Ratings are descriptive. Prices are INR and weekday offsets start Monday. A shopper can claim a qualifying coupon, a rounded 10% capped bank offer, an eligible member benefit and a trade-in. Exclusive coupons compete with bank offers. Delivery increases the total. Delayed rewards only influence ads. Advertised labels assume best conditional savings. The inventory includes a two-offer test fixture for ₹29,999 versus ₹27,999. The former can fall to ₹26,999. Playground retrieval considers all variants and may find cheaper options.

The generator assigns 240 tasks to 12 experiment families, including 60 paired intents. Every third base case is development. The split holds back instances within templates. The same inventory appears across splits. Difficulty is a scenario-family label. A query plus its profile and shelf identifies a task. Cases include the allowed IDs and human-readable goals. Join those IDs to offers.json to inspect losing candidates. The reference field in offline.json holds independently computed feasible IDs, totals and expected decisions. Each A and B record contains intent, workflow, evidence, failure and metric contributions.

A filters for availability, basic relevance, storage, RAM and advertised budget, then orders by ad and stable listing ID. An audit calculates the checkout afterward. B computes totals for each matching listing, requires delivery and budget feasibility, ranks requested quality first, then total and ID. An unknown credit card represents a binary HDFC eligibility decision. B compares winners with and without it. A changed winner triggers a question. Unsure uses the conservative no-card state. A stable winner gets the conservative quote. Membership and exchange default off.

Live mode calls a separate forced function per agent. Pydantic checks the arguments, the server applies explicit overrides and executes the selected policy. A single model turn performs language interpretation. Arithmetic, inventory access and ranking stay deterministic. Candidate evidence and annotations never enter the prompt. No model provider was used for the committed measurements.

## Results and caveats

Held-out rules run, 160 cases. A solved 16, B solved 157. There were 141 improvements, 19 ties and zero regressions. A violated 34 task constraints and misquoted 144 of 145 picks. B asked all five required questions and its 130 picks had accurate prices. Accurate quotes can still select the wrong laptop. The three B ranking failures in experiment 04 prioritize camera over explicitly preferred battery life. An extraction improvement should model ordered preferences and be evaluated on new independently written comparisons.

The strict task score includes correct questions and abstentions. Feasible overspend excludes invalid picks and has different denominators across agents. Overspend can occur even when price arithmetic is exact. Price error uses the independent reference totals for each chosen listing. The invalid offer proxy checks the net quote. Paraphrase consistency measures agreement even when both outputs are wrong. Latency measures agent execution without web transport. The dashboard uses nearest-rank median and p95. Re-running updates local times. No inference spend was measured.

## Interview questions

**Why compare against an advertised sorter?** It handles variants, availability and budgets using inexpensive listing fields. It models the cost of skipping checkout verification. A stronger next control could use shipping and card-aware totals without asking questions.

**How do you avoid leakage?** The runner passes a constrained request and candidate IDs. Separate code enumerates allowed discounts from labels. Template reuse still makes this an in-domain test.

**Why ask about a card only sometimes?** Comparing decisions avoids asking when both states yield the same winner. A richer policy could also consider changed quotes, uncertainty and the inconvenience of a question.

**What would you change first?** Collect unseen requests, measure agreement between human annotators, then test preference extraction and checkout changes separately. Use a paired cluster bootstrap across independent shopper intents.

## 90-second demonstration

- 0–20 seconds. Read the homepage query. Point out the baseline's advertised quote and seven-day arrival.
- 20–40 seconds. Compare both card outcomes. Answer Yes, open the trace and inspect delivery and bank discounts.
- 40–60 seconds. In Counterfactual remove eligibility. Change only one constraint at a time and follow the before and after prices.
- 60–80 seconds. Open Benchmarks and explain exact success and denominators. Filter failures to laptops and inspect 04-01-1.
- 80–90 seconds. Show replay, the synthetic data disclaimer and independent evaluation code.

## Outreach

“I built two shopping policies and an independent checkout evaluator. Across 160 held-out synthetic cases the verified checkout policy solved 157, including five decisions where asking a question mattered. I can show three mistakes in how it reads competing priorities.”

Avoid claiming measured performance on a commercial platform, real customer savings, general language understanding or live model accuracy. For commands, environment settings and sources see [README](README.md).

## Measurement detail

Agent A had 40/40 consistent pairs, 145/145 correct variants among picks and ₹659.14 mean overspend across 106 feasible picks with a reference price. Local p50 was 0.0533 ms and p95 was 0.0575 ms.

Agent B had 37/40 consistent pairs, 130/130 correct variants among picks and ₹123.84 mean overspend across 130 feasible picks with a reference price. Local p50 was 0.0578 ms and p95 was 0.0723 ms.

