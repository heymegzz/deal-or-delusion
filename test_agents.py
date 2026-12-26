import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from engine import Request, checkout, parse, run, catalog
from main import app
from benchmark import reference, evaluate

cases = json.loads(Path("cases.json").read_text())


def test_inventory_and_labels():
    assert len(set(o["product"] for o in catalog)) >= 100
    assert len(set(o["id"] for o in catalog)) == len(catalog) >= 300
    assert len({c["query"] for c in cases}) >= 120
    assert len({c["id"] for c in cases}) == len(cases)
    assert len({c["pair"] for c in cases if c["pair"]}) >= 30
    assert all(0 < o["ad"] <= o["base"] and 1 <= o["days"] <= 7 for o in catalog)
    assert len({c["experiment"] for c in cases}) == 12
    assert {c["pair"] for c in cases if c["pair"] and c["split"] == "held"}.isdisjoint(
        c["pair"] for c in cases if c["split"] == "dev"
    )


@pytest.mark.parametrize(
    "stack,card,expected",
    [(True, "HDFC", 8600), (False, "HDFC", 9100), (True, "none", 9600)],
)
def test_checkout(stack, card, expected):
    o = catalog[0] | dict(
        base=10000,
        bank="HDFC",
        cap=3000,
        minimum=9999,
        coupon=500,
        stack=stack,
        fee=100,
        reward=5000,
    )
    x = parse("phone").model_copy(update={"card": card})
    assert checkout(o, x) == expected
    assert checkout(o | dict(minimum=11000), parse("phone")) == 10100


def test_decision_boundary():
    q = Request(query="256GB phone under ₹30,000 by Friday")
    pool = ["0-2-0", "0-2-1"]
    a = run(q, "B", pool)
    assert a["action"] == "ask"
    assert [x["price"] for x in a["branches"].values()] == [26999, 27999]
    assert run(q, "B", pool[1:])["action"] == "pick"
    assert run(q.model_copy(update={"days": 0}), "B")["action"] == "abstain"
    assert run(q.model_copy(update={"storage": 512}), "B", pool)["action"] == "abstain"
    assert run(q.model_copy(update={"budget": 27000}), "B", pool)["action"] == "ask"


def test_parser():
    x = parse("laptop 16GB RAM and 512GB storage under ₹90,000 before Friday")
    assert (x.ram, x.storage, x.days, x.budget) == (16, 512, 3, 90000)


def test_replay():
    client = TestClient(app)
    c = cases[0]
    payload = dict(query=c["query"], scenario=c["id"], **c["context"])
    r = client.post("/api/compare", json=payload)
    assert r.status_code == 200
    assert r.json()[1]["offer"]["id"] in c["pool"]
    assert client.post("/api/compare", json=payload | dict(days=-1)).status_code == 422
    assert (
        client.post("/api/compare", json=payload | dict(url="foo")).status_code == 422
    )


def test_oracle_and_regressions():
    rows = json.loads(Path("offline.json").read_text())["rows"]
    assert cases == [{k: r[k] for k in cases[0]} for r in rows]
    for c in rows:
        ref = reference(c)
        assert ref == c["reference"]
        for agent in "AB":
            result = run(Request(query=c["query"], **c["context"]), agent, c["pool"])
            audited = evaluate(c, ref, result)
            assert audited["failure"] == c[agent]["failure"]
            assert audited["price"] == c[agent]["price"]
            assert audited["key"] == c[agent]["key"]


def test_provider(monkeypatch):
    import engine

    monkeypatch.setenv("LLM_URL", "https://example.invalid/v1/chat/completions")
    monkeypatch.setenv("LLM_MODEL", "unit-test")

    class Response:
        def raise_for_status(self):
            pass

        def json(self):
            return self.payload

    def respond(url, json, **kwargs):
        f = json["tools"][0]["function"]
        call = dict(name=f["name"], arguments=parse("laptop 512gb").model_dump_json())
        response = Response()
        response.payload = dict(
            choices=[dict(message=dict(tool_calls=[dict(function=call)]))],
            usage=dict(total_tokens=90),
        )
        return response

    monkeypatch.setattr(engine.httpx, "post", respond)
    for k in "AB":
        out = run(Request(query="a notebook", live=True, card="none"), k)
        assert out["offer"]["storage"] >= 512 and out["tokens"] == 90
