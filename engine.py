import json, re, os, time
from typing import Literal
from pathlib import Path
import httpx
from pydantic import BaseModel, Field, ConfigDict

catalog = json.loads(Path("offers.json").read_text())
banks = Literal["unknown", "HDFC", "SBI", "none"]
preferences = Literal["price", "camera", "battery", "sound", "both"]


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Intent(Schema):
    category: Literal[
        "phone", "laptop", "headphones", "accessory", "appliance", "unknown"
    ]
    budget: int = Field(ge=0, le=10000000)
    storage: int = Field(ge=0, le=4096)
    ram: int = Field(ge=0, le=256)
    days: int = Field(ge=0, le=30)
    preference: preferences
    card: banks
    member: bool
    exchange: bool


class Request(Schema):
    query: str = Field(min_length=2, max_length=500)
    scenario: str | None = Field(None, max_length=20)
    card: banks | None = None
    budget: int | None = Field(None, ge=0, le=10000000)
    days: int | None = Field(None, ge=0, le=30)
    storage: int | None = Field(None, ge=0, le=4096)
    member: bool | None = None
    exchange: bool | None = None
    preference: preferences | None = None
    cashback: bool = True
    compatible: bool | None = None
    live: bool = False


class Decision(Schema):
    action: Literal["pick", "ask", "abstain"]
    offer: dict | None = None
    price: int | None = None
    reason: str
    trace: list[str]
    branches: dict | None = None


def parse(query):
    q = query.lower().replace(",", "")

    def number(pattern, default):
        match = re.search(pattern, q)
        return int(match[1]) if match else default

    cat = next(
        (
            c
            for c, p in [
                ("headphones", "headphone|earbud|headset"),
                ("laptop", "laptop|notebook"),
                ("phone", "phone|mobile|handset"),
                ("accessory", "accessor|charger|cable"),
                ("appliance", r"appliance|\bfan\b"),
            ]
            if re.search(p, q)
        ),
        "unknown",
    )
    budget = number(
        r"(?:under|below|within ₹|budget|limit is|up to|less than|max) *(?:of *)?(?:rs\.?|₹)? *(\d+)(?!\d| days?)",
        10000000,
    )
    if re.search(r"\d+k\b", q) and budget < 10000:
        budget *= 1000
    if budget < 10000000 and ("below" in q or "less than" in q):
        budget -= 1
    days = number(r"(\d+) days?", 7)
    for n, d in enumerate(
        "monday tuesday wednesday thursday friday saturday sunday".split()
    ):
        if d in q:
            days = n - int("before" in q)
    card = (
        "none"
        if re.search(
            "no (?:credit )?card|don't have a (?:credit )?card|without (?:a )?card", q
        )
        else "SBI" if "sbi" in q else "HDFC" if "hdfc" in q else "unknown"
    )
    if "within 48 hours" in q:
        days = 2
    pref = (
        "both"
        if "battery and camera" in q
        else next((p for p in ["sound", "camera", "battery"] if p in q), "price")
    )
    return Intent(
        category=cat,
        budget=max(0, min(10000000, budget)),
        days=max(0, days),
        storage=number(r"(\d+) *gb(?! *ram)", 0),
        ram=number(r"(\d+) *gb *ram", 0),
        preference=pref,
        card=card,
        member=bool(re.search("i (?:am a member|have premium)", q)),
        exchange="with exchange" in q,
    )


def infer(query, agent):
    url = os.environ["LLM_URL"]
    if not url.startswith(("https://", "http://localhost:", "http://127.0.0.1:")):
        raise ValueError()
    name = "search_listings" if agent == "A" else "compare_checkouts"
    schema = Intent.model_json_schema()
    system = f"""Call {name} once for this shopping request. Extract literal constraints, never compute prices. Monday today, Friday 4, before Friday 3. Defaults budget 10000000 (inclusive), days 7, storage and RAM 0 GB, card unknown (none if denied), member and exchange false, preference price. both means camera and battery. Unsupported categories unknown."""
    payload = dict(
        model=os.environ["LLM_MODEL"],
        messages=[
            dict(role="system", content=system),
            dict(role="user", content=query),
        ],
        tools=[dict(type="function", function=dict(name=name, parameters=schema))],
        tool_choice=dict(type="function", function=dict(name=name)),
        max_tokens=350,
    )
    for retry in range(2):
        try:
            response = httpx.post(
                url,
                json=payload,
                headers={"Authorization": "Bearer " + os.getenv("LLM_KEY", "")},
                timeout=12,
            )
            response.raise_for_status()
            data = response.json()
            (call,) = data["choices"][0]["message"]["tool_calls"]
            if call["function"]["name"] != name:
                raise ValueError()
            return (
                Intent.model_validate_json(call["function"]["arguments"]),
                data.get("usage") or {},
            )
        except httpx.TransportError:
            if retry:
                raise


def checkout(o, x):
    coupon = o["coupon"] if o["base"] >= o["minimum"] else 0
    bank = min(o["cap"], round(o["base"] * 0.1)) if o["bank"] == x.card != "none" else 0
    if not o["stack"]:
        if bank >= coupon:
            coupon = 0
        else:
            bank = 0
    return (
        o["base"]
        + o["fee"]
        - coupon
        - bank
        - o["member"] * x.member
        - o["exchange"] * x.exchange
    )


def choose(rows, x):
    def rank(o):
        quality = (
            o["battery"] + o["camera"]
            if x.preference == "both"
            else o.get(x.preference, 0)
        )
        return -quality, checkout(o, x), o["id"]

    return min(
        (
            o
            for o in rows
            if o["stock"] and o["days"] <= x.days and checkout(o, x) <= x.budget
        ),
        key=rank,
        default=None,
    )


def decide(rows, x, agent):
    rows = [o for o in rows if x.category in ("unknown", o["category"])]
    trace = [f"Retrieve · {len(rows)} listings"]
    if x.category == "unknown":
        return Decision(
            action="ask", reason="Which product category do you want?", trace=trace
        )
    exact = [o for o in rows if o["storage"] >= x.storage and o["ram"] >= x.ram]
    trace.append(f"Variant · {len(exact)} compatible listings")
    if agent == "A":
        hits = [o for o in exact if o["stock"] and o["ad"] <= x.budget]
        winner = min(hits, key=lambda o: (o["ad"], o["id"]), default=None)
        trace.append(f"Rank · {len(hits)} in stock within advertised budget")
        if winner:
            return Decision(
                action="pick",
                offer=winner,
                price=winner["ad"],
                reason="Lowest advertised price for a matching variant.",
                trace=trace,
            )
    else:
        winner = choose(exact, x)
        trace.append(
            f"Checkout · {len(exact)} listings evaluated for price, availability and delivery"
        )
        if x.card == "unknown":
            eligible = x.model_copy(update={"card": "HDFC"})
            alt = choose(exact, eligible)
            trace.append("Compare · HDFC versus no card")
            if alt != winner:

                def summary(o, user):
                    return (
                        dict(
                            name=o["product"] + " · " + o["store"],
                            price=checkout(o, user),
                        )
                        if o
                        else None
                    )

                return Decision(
                    action="ask",
                    reason="Do you have an eligible HDFC credit card?",
                    trace=trace,
                    branches={"yes": summary(alt, eligible), "no": summary(winner, x)},
                )
        if winner:
            return Decision(
                action="pick",
                offer=winner,
                price=checkout(winner, x),
                trace=trace,
                reason=f'Best feasible match by {x.preference}. Delivery in {winner['days']} day{'s' if winner['days'] != 1 else ''}. Future rewards excluded.',
            )
    return Decision(
        action="abstain",
        reason="No listing meets the checked requirements.",
        trace=trace,
    )


def run(req, agent, pool=None):
    start = time.perf_counter()
    x, usage = infer(req.query, agent) if req.live else (parse(req.query), {})
    controls = req.model_dump(
        exclude_none=True,
        exclude={"scenario", "query", "live", "compatible", "cashback"},
    )
    x = Intent.model_validate(x.model_dump() | controls)
    rows = []
    for item in catalog:
        if pool is not None and item["id"] not in pool:
            continue
        o = item.copy()
        if not req.cashback:
            o["ad"] += o["reward"]
            o["reward"] = 0
        if req.compatible is not None:
            diff = (
                min(o["coupon"], o["cap"], round(o["base"] * 0.1))
                if o["bank"] != "none" and o["base"] >= o["minimum"]
                else 0
            )
            o["ad"] += diff * (int(o["stack"]) - int(req.compatible))
            o["stack"] = req.compatible
        rows.append(o)
    cost = None
    if (
        usage
        and os.getenv("INPUT_USD")
        and os.getenv("OUTPUT_USD")
        and "prompt_tokens" in usage
        and "completion_tokens" in usage
    ):
        cost = (
            usage["prompt_tokens"] * float(os.environ["INPUT_USD"])
            + usage["completion_tokens"] * float(os.environ["OUTPUT_USD"])
        ) / 1e6
    result = decide(rows, x, agent).model_dump()
    if result["offer"]:
        result["checkout"] = checkout(result["offer"], x)
    return result | dict(
        intent=x.model_dump(),
        ms=round((time.perf_counter() - start) * 1000, 4),
        tokens=usage.get("total_tokens"),
        cost=cost,
    )
