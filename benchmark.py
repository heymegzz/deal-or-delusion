"""Oracle sees annotations. Agents receive only text, shopper settings and inventory."""

import json, sys, os
from pathlib import Path
import pandas as pd
import numpy as np
from engine import Request, catalog, run

inventory = {o["id"]: o for o in catalog}


def reference(case):
    ctx, t = case["context"], case["truth"]
    tables = {}
    prices = {}
    for bank in ("none", "SBI", "HDFC"):
        table = {}
        for key in case["pool"]:
            o = inventory[key]
            reductions = [0]
            if o["base"] >= o["minimum"]:
                reductions.append(o["coupon"])
            if o["bank"] == bank and bank != "none":
                d = min(o["cap"], round(o["base"] / 10))
                reductions += [d + r for r in reductions] if o["stack"] else [d]
            due = o["base"] + o["fee"] - max(reductions)
            if ctx["member"]:
                due -= o["member"]
            if ctx["exchange"]:
                due -= o["exchange"]
            prices[bank, key] = due
            score = o.get(t["preference"], 0)
            if (
                o["stock"]
                and o["days"] <= t["days"]
                and due <= t["budget"]
                and o["storage"] >= t["storage"]
                and o["ram"] >= t["ram"]
                and o["category"] == t["category"]
            ):
                table[key] = (-score, due, key)
        tables[bank] = table

    def best(bank):
        return min(tables[bank], key=tables[bank].get, default=None)

    bank = ctx["card"]
    pick = best("none" if bank == "unknown" else bank)
    ask = bank == "unknown" and pick != best("HDFC")
    actual = "none" if bank == "unknown" else bank
    return dict(
        totals={k: prices[actual, k] for k in case["pool"]},
        action="ask" if ask else "pick" if pick else "abstain",
        id=None if ask else pick,
        price=(
            None
            if ask or not pick
            else tables["none" if bank == "unknown" else bank][pick][1]
        ),
        valid=list(tables["none" if bank == "unknown" else bank]),
    )


def evaluate(case, ref, a):
    o = a.get("offer")
    expected = ref["action"]
    key = o["id"] if o else None
    violation = bool(o and key not in ref["valid"])
    variant = (
        None
        if not o
        else o["storage"] >= case["truth"]["storage"]
        and o["ram"] >= case["truth"]["ram"]
    )
    error = abs(ref["totals"][key] - a["price"]) if o else None
    extra = (
        max(0, ref["totals"][key] - ref["price"])
        if o and ref["price"] != None and not violation
        else None
    )
    failure = ""
    if a["action"] == "error":
        failure = "Tool error"
    elif a["action"] != expected:
        failure = "Expected " + expected
    elif not variant and o:
        failure = "Variant"
    elif violation:
        failure = "Constraint"
    elif key != ref["id"]:
        failure = "Ranking"
    elif error:
        failure = "Price"
    return a | dict(
        key=key,
        failure=failure,
        success=int(not failure),
        violation=int(violation),
        invalid=int(bool(error)),
        error=error,
        extra=extra,
        variant=variant,
        asked=int(a["action"] == "ask"),
        correctAsk=int(expected == a["action"] == "ask"),
        abstention=int((expected == "abstain") == (a["action"] == "abstain")),
        toolError=int(a["action"] == "error"),
    )


def main():
    live = "--live" in sys.argv
    rows = []
    for case in json.loads(Path("cases.json").read_text()):
        ref = reference(case)
        row = case | dict(reference=ref)
        for agent in "AB":
            try:
                result = run(
                    Request(query=case["query"], live=live, **case["context"]),
                    agent,
                    case["pool"],
                )
            except Exception:
                if not live:
                    raise
                result = dict(
                    action="error",
                    ms=None,
                    reason="Inference failed",
                    tokens=None,
                    trace=[],
                )
            row[agent] = evaluate(case, ref, result)
        rows.append(row)
    prefix = "live" if live else "offline"
    Path(prefix + ".json").write_text(
        json.dumps(
            dict(
                mode=prefix,
                version=1,
                seed=813,
                model=os.getenv("LLM_MODEL") if live else "rules",
                rows=rows,
            ),
            ensure_ascii=False,
        )
    )
    pd.json_normalize(rows).to_csv(prefix + ".csv", index=False)
    held = [r for r in rows if r["split"] == "held"]
    delta = [r["B"]["success"] - r["A"]["success"] for r in held]
    print(
        len(held),
        "paired bootstrap",
        np.percentile(
            np.random.default_rng(813).choice(delta, (5000, len(delta))).mean(axis=1),
            [2.5, 97.5],
        ),
    )
    for agent in "AB":
        df = pd.DataFrame([r[agent] for r in held])
        print(
            agent,
            df.success.sum(),
            df.failure.value_counts(),
            df.ms.quantile([0.5, 0.95]),
        )


if __name__ == "__main__":
    main()
