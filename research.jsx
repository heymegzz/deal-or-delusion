import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Answer, fetchData, pct, money, labels } from "./src";
const count = (rows, test) => rows.filter(test).length;
const rate = (n, d) => (d ? n / d : null);
function metrics(rows, k) {
  const results = rows.map((r) => r[k]),
    picks = results.filter((a) => a.offer);
  const values = (name) => results.map((a) => a[name]).filter((v) => v != null);
  const sum = (name) => values(name).reduce((a, b) => a + b, 0);
  const mean = (name) => rate(sum(name), values(name).length);
  const latency = values("ms").sort((a, b) => a - b);
  const groups = Object.groupBy(
    rows.filter((r) => r.pair),
    (r) => r.pair,
  );
  const pairs = Object.values(groups).filter((g) => g.length === 2);
  const consistent = count(
    pairs,
    ([a, b]) =>
      a[k].action === b[k].action &&
      a[k].key === b[k].key &&
      a[k].price === b[k].price &&
      !a[k].toolError &&
      !b[k].toolError,
  );
  const costs = values("cost");
  const n = rows.length;
  return [
    [
      "Task success",
      pct(mean("success")),
      n,
      "Exact action, winning listing and payable quote.",
    ],
    [
      "Constraint violations",
      pct(mean("violation")),
      n,
      "Selection outside the reference feasible set.",
    ],
    [
      "Invalid offers",
      pct(rate(sum("invalid"), picks.length)),
      picks.length,
      "Quoted price differs from eligible checkout among picks.",
    ],
    [
      "Checkout error",
      money(Math.round(mean("error")) || (picks.length ? 0 : null)),
      picks.length,
      "Mean absolute quote error on picks, rounded.",
    ],
    [
      "Avoidable overspend",
      values("extra").length ? money(Math.round(mean("extra"))) : "N/A",
      values("extra").length,
      "Mean excess due on feasible picks with a reference price.",
    ],
    [
      "Variant accuracy",
      pct(mean("variant")),
      picks.length,
      "Picks meeting minimum RAM and storage.",
    ],
    [
      "Paraphrase consistency",
      pct(rate(consistent, pairs.length)),
      pairs.length,
      "Complete pairs with identical action, offer and price.",
    ],
    [
      "Question precision",
      pct(rate(sum("correctAsk"), sum("asked"))),
      sum("asked"),
      "Questions justified by the oracle.",
    ],
    [
      "Question recall",
      pct(
        rate(
          sum("correctAsk"),
          count(rows, (r) => r.reference.action === "ask"),
        ),
      ),
      count(rows, (r) => r.reference.action === "ask"),
      "Required questions that were asked.",
    ],
    [
      "Abstention accuracy",
      pct(mean("abstention")),
      n,
      "Agreement on whether to abstain.",
    ],
    [
      "Tool failures",
      pct(mean("toolError")),
      n,
      "Failed agent workflows per attempt.",
    ],
    ...[50, 95].map((p) => [
      "p" + p + " latency",
      latency.length
        ? latency[Math.ceil((latency.length * p) / 100) - 1] + " ms"
        : "N/A",
      latency.length,
      "Nearest rank wall time per completed call.",
    ]),
    [
      "Mean tokens",
      mean("tokens")?.toFixed(1) ?? "N/A",
      values("tokens").length,
      "Provider-reported total tokens per measured call.",
    ],
    [
      "Estimated cost",
      costs.length ? "$" + mean("cost").toFixed(6) : "N/A",
      costs.length,
      "Mean per call using configured USD rates.",
    ],
  ];
}
export function Research({ fail, status }) {
  const [dataset, set] = useState(),
    [mode, switchTo] = useState("offline"),
    [error, report] = useState("");
  const [filters, update] = useState({ split: "held" }),
    [q, search] = useState("");
  useEffect(() => {
    report("");
    set(null);
    fetchData("/data/" + mode + ".json")
      .then(set)
      .catch((e) => report(e.message));
  }, [mode]);
  if (!dataset) return <p>{error || "Loading results…"}</p>;
  const all = dataset.rows.map((r) => ({
    ...r,
    category: r.truth.category,
    issue:
      r.B.failure && r.A.success
        ? "Regression"
        : r.B.failure || r.A.failure || "Pass",
  }));
  const rows = all.filter(
    (r) =>
      (!fail || r.issue !== "Pass") &&
      Object.entries(filters).every(([k, v]) => !v || r[k] === v) &&
      (r.query + r.id).toLowerCase().includes(q.toLowerCase()),
  );
  const groups = Object.entries(Object.groupBy(rows, (r) => r.experiment)).map(
    ([name, g]) => ({
      name,
      n: g.length,
      ...Object.fromEntries(
        labels.map((l, i) => [
          l,
          +(
            (100 * count(g, (r) => r[i ? "B" : "A"].success)) /
            g.length
          ).toFixed(1),
        ]),
      ),
    }),
  );
  const a = metrics(rows, "A"),
    b = metrics(rows, "B");
  return (
    <>
      <div className="controls mb-6">
        {["split", "category", "difficulty", "issue", "experiment"].map((k) => (
          <label key={k}>
            {k === "issue" ? "Outcome" : k}
            <select
              value={filters[k] || ""}
              onChange={(e) => update({ ...filters, [k]: e.target.value })}
            >
              <option value="">All</option>
              {[...new Set(all.map((r) => r[k]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        {status.results && (
          <label>
            Run
            <select value={mode} onChange={(e) => switchTo(e.target.value)}>
              <option>offline</option>
              <option>live</option>
            </select>
          </label>
        )}
        {fail && (
          <label>
            Search
            <input
              type="search"
              placeholder="Query or ID"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        )}
      </div>
      <p>
        {rows.length} cases · {mode} v{dataset.version} · {dataset.model} · seed{" "}
        {dataset.seed}
      </p>
      {!rows.length ? (
        <p className="pad">No matching cases. Try broader filters.</p>
      ) : fail ? (
        rows.map((r) => (
          <details className="box case" key={r.id}>
            <summary>
              {r.id} · {r.query} <span className="bad">{r.issue}</span>
            </summary>
            <p>
              Inventory · {r.pool.length} listings · {r.reference.valid.length}{" "}
              feasible
            </p>
            <p>
              Minimum {r.truth.storage} GB · {r.truth.days} days ·{" "}
              {money(r.truth.budget)} · {r.truth.preference}
            </p>
            <p>
              Reference · {r.reference.action} {r.reference.id}{" "}
              {r.reference.price != null && money(r.reference.price)}
            </p>
            <p>
              {r.experiment} · {JSON.stringify(r.context)}
            </p>
            <div className="duo">
              {["A", "B"].map((k, i) => (
                <Answer key={k} i={i} a={r[k]} />
              ))}
            </div>
            <p>
              {
                {
                  Variant:
                    "Verify minimum storage and RAM against the annotation.",
                  Price:
                    "The quote assumes conditional savings. Validate discounts and delivery fees.",
                  Constraint:
                    "Check budget, availability and delivery before ranking.",
                  Ranking:
                    r.B.failure === "Ranking"
                      ? "The keyword parser misreads priority. Resolve comparative language before scoring."
                      : "Re-rank using eligible totals and requested quality.",
                  Regression:
                    "Compare parsed intent with annotations before changing ranking.",
                  "Expected ask": "Compare both card states before committing.",
                  "Expected abstain":
                    "Reject infeasible listings before ranking.",
                  "Expected pick":
                    "Check extraction and eligibility against the reference.",
                  "Tool error": "Check model schema and timeout.",
                }[r.issue]
              }
            </p>
            <a
              className="btn"
              href={
                "/playground?input=" +
                encodeURIComponent(
                  JSON.stringify({
                    query: r.query,
                    ...r.context,
                    scenario: r.id,
                  }),
                )
              }
            >
              Replay in playground →
            </a>
          </details>
        ))
      ) : (
        <>
          <div className="box pad my-6">
            <h2>Task success by experiment (%)</h2>
            <p>Baseline in grey · Context-aware in green</p>
            <ResponsiveContainer width="100%" height={groups.length * 56 + 42}>
              <BarChart data={groups} layout="vertical">
                <XAxis type="number" domain={[0, 100]} />
                <YAxis
                  width={120}
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <Tooltip
                  labelFormatter={(l, p) => l + " · n=" + p[0]?.payload.n}
                />
                <Bar dataKey="Baseline" fill="#9da59e" />
                <Bar dataKey="Context-aware" fill="#176447" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <h2>
            {count(rows, (r) => !r.A.success && r.B.success)} improved ·{" "}
            {count(rows, (r) => r.A.success && !r.B.success)} regressed ·{" "}
            {count(rows, (r) => r.A.success === r.B.success)} tied
          </h2>
          {mode === "offline" && (
            <p>
              Whole offline held-out set · paired gain 88.1 percentage points ·
              95% paired bootstrap interval 82.5 to 93.1 points. Related queries
              can make this interval too narrow.
            </p>
          )}
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Baseline</th>
                  <th>Context-aware</th>
                  <th>Definition</th>
                </tr>
              </thead>
              <tbody>
                {a.map(([name, val, n, d], i) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>
                      {val} <p>n={n}</p>
                    </td>
                    <td>
                      {b[i][1]} <p>n={b[i][2]}</p>
                    </td>
                    <td>{d}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            N/A indicates missing measurement or zero denominator. Downloads
            contain the entire run.
          </p>
          {["json", "csv"].map((t) => (
            <a
              className="btn"
              key={t}
              download
              href={"/data/" + mode + "." + t}
            >
              Download {t.toUpperCase()} ↓
            </a>
          ))}
        </>
      )}
    </>
  );
}
