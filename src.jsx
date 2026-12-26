import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Tag,
  ArrowRight,
  ArrowUpRight,
  Menu,
  FlaskConical,
  SlidersHorizontal,
  Check,
  CircleAlert,
  ShoppingCart,
  GitCompareArrows,
  Download,
  Info,
  Play,
  Smartphone,
  ChevronDown,
} from "lucide-react";
import { motion } from "framer-motion";
import Illustration from "./hero";
import "@fontsource-variable/inter";
import "./style.css";
const path = location.pathname.slice(1),
  params = new URLSearchParams(location.search);
const links = {
  "": "Home",
  playground: "Playground",
  benchmarks: "Benchmarks",
  failures: "Failures",
  counterfactual: "Counterfactual",
  methodology: "Methodology",
  about: "About",
};
export const money = (n) =>
  n == null ? "N/A" : "₹" + n.toLocaleString("en-IN");
export const pct = (n) => (n == null ? "N/A" : +(100 * n).toFixed(1) + "%");
const examples = [
  "Find me the cheapest 256GB phone under ₹30,000 that arrives by Friday.",
  "Find me the cheapest 256GB phone under ₹30,000. I don't have a credit card.",
  "I need headphones under ₹5,000 delivered before Friday. Sound quality matters more than battery life.",
  "Which laptop is actually cheaper if I ignore cashback and exchange offers?",
  "Find me a phone for my parents under ₹20,000. Battery and camera matter most.",
  "I have an SBI card but no premium memberships. Find the best deal.",
  "Find the cheapest laptop with 16GB RAM and at least 512GB storage.",
];
export const labels = ["Baseline", "Context-aware"];
function Header() {
  const [open, toggle] = useState(false);
  return (
    <header>
      <nav className="wrap flex items-center justify-between">
        <a className="brand flex items-center gap-2" href="/">
          <Tag fill="#146749" color="white" size={31} />
          Deal or Delusion?
        </a>
        <div className={"links " + (open ? "open" : "")}>
          {Object.entries(links).map(([url, label]) => (
            <a
              className={path === url ? "active" : ""}
              key={url}
              href={"/" + url}
            >
              {label}
            </a>
          ))}
        </div>
        <button
          className="mobile"
          aria-label="Navigation"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <Menu />
        </button>
        <a
          className="repo"
          href="https://github.com/heymegzz"
          aria-label="Meghna on GitHub"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .8a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.25.8-.55v-2.2c-3.3.72-4-1.4-4-1.4-.52-1.35-1.3-1.7-1.3-1.7-1-.72.08-.7.08-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.45 1 .1-.76.4-1.3.75-1.6-2.65-.3-5.4-1.3-5.4-5.9 0-1.3.45-2.35 1.2-3.2-.12-.3-.52-1.52.12-3.16 0 0 1-.32 3.3 1.22a11 11 0 0 1 6 0C17.5 4.7 18.5 5 18.5 5c.65 1.64.25 2.85.12 3.15.76.86 1.2 1.91 1.2 3.2 0 4.6-2.8 5.6-5.45 5.9.44.37.82 1.1.82 2.22v3.18c0 .3.2.66.82.55A11.5 11.5 0 0 0 12 .8" />
          </svg>
        </a>
      </nav>
    </header>
  );
}
export function Answer({ a, i, change, compact = false }) {
  const o = a.offer,
    x = a.intent;
  return (
    <article className={"agent " + (i ? "smart" : "")}>
      <div className="flex gap-3 items-center">
        <b className="letter">{i ? "B" : "A"}</b>
        <h3>{labels[i]}</h3>
        {a.failure && <span className="bad">{a.failure}</span>}
      </div>
      {o && (
        <>
          <div className="flex justify-between items-center gap-2 my-5">
            <div>
              <strong>
                {o.product} {o.storage > 0 && o.storage + "GB"}
              </strong>
              <p>
                {o.store} · {o.days} {o.days === 1 ? "day" : "days"}
              </p>
            </div>
            <div className="text-right">
              <b className="amount">{money(a.price)}</b>
              <p>{i ? "Payable" : "Advertised"}</p>
            </div>
          </div>
          {!i && a.checkout !== a.price && (
            <p className="bad">
              <CircleAlert size={15} /> Checkout costs{" "}
              {money(a.checkout - a.price)} more
            </p>
          )}
        </>
      )}
      <p className={a.branches ? "ask" : ""}>{a.reason}</p>
      {o && x && o.days > x.days && (
        <p className="bad">
          Late by {o.days - x.days} {o.days - x.days === 1 ? "day" : "days"}
        </p>
      )}
      {a.action === "ask" && !a.branches && change && (
        <div className="flex flex-wrap gap-2 my-3">
          {["phone", "laptop", "headphones", "appliance", "accessory"].map(
            (category) => (
              <button
                key={category}
                onClick={() => change(null, false, category)}
              >
                {category}
              </button>
            ),
          )}
        </div>
      )}
      {a.branches && (
        <>
          <div className="my-3">
            {Object.entries(a.branches).map(([k, v]) => (
              <p key={k}>
                {k === "yes" ? "With" : "Without"} card ·{" "}
                {v ? v.name + " " + money(v.price) : "No match"}
              </p>
            ))}
            {a.branches.no && a.branches.yes && (
              <strong>
                {money(Math.abs(a.branches.no.price - a.branches.yes.price))}{" "}
                difference
              </strong>
            )}
          </div>
          {change &&
            ["Yes", "No", "Not sure"].map((s, j) => (
              <button
                key={s}
                onClick={() => change(["HDFC", "none", "none"][j], j === 2)}
              >
                {s}
              </button>
            ))}
        </>
      )}
      {!compact && (
        <details>
          <summary>Evidence & tool trace</summary>
          {o && (
            <div>
              {Object.entries({
                Base: o.base,
                Advertised: o.ad,
                Delivery: o.fee,
                "Applied discounts": o.base + o.fee - a.checkout,
                "Pay now": a.checkout,
                "Reward after 30 days": o.reward,
              }).map(([k, v]) => (
                <p key={k} className="flex justify-between">
                  {k}
                  <b>{money(v)}</b>
                </p>
              ))}
              <p>
                Minimum order {money(o.minimum)} · Premium saving{" "}
                {money(o.member)} · Trade-in {money(o.exchange)}
              </p>
              <p>
                Coupon{" "}
                {o.base < o.minimum
                  ? "below threshold"
                  : o.coupon
                    ? "qualifies"
                    : "unavailable"}{" "}
                · Bank{" "}
                {o.bank === x.card && x.card !== "none"
                  ? "eligible"
                  : "excluded"}{" "}
                · Premium {x.member ? "active" : "inactive"} · Exchange{" "}
                {x.exchange ? "active" : "inactive"}
              </p>
              <p>
                {o.bank} · 10% bank cap {money(o.cap)} · Coupon{" "}
                {money(o.coupon)} from {money(o.minimum)} ·{" "}
                {o.stack ? "Stackable" : "Exclusive"} · Premium{" "}
                {money(o.member)} · Exchange {money(o.exchange)} · Seller{" "}
                {o.rating}/5
              </p>
              <p>
                Battery {o.battery} · Camera {o.camera} · Sound {o.sound} / 10
              </p>
            </div>
          )}
          {x && (
            <p>
              {x.category} · {x.storage}GB minimum · {x.ram}GB RAM minimum ·{" "}
              {x.card} · {x.days} days · {x.preference} ·{" "}
              {x.member ? "Member" : "Guest"} ·{" "}
              {x.exchange ? "Exchange" : "No exchange"} ·{" "}
              {x.budget === 10000000 ? "Open budget" : money(x.budget)}
            </p>
          )}
          {(a.trace || []).map((t) => (
            <p key={t}>
              <Check size={14} /> {t}
            </p>
          ))}
          <code>
            {a.ms} ms · {a.tokens ?? "N/A"} tokens
          </code>
        </details>
      )}
    </article>
  );
}
export async function fetchData(url, opts) {
  let r = await fetch(url, opts);
  if (!r.ok)
    throw Error(
      {
        429: "Rate limit reached. Retry in one minute.",
        422: "Check input length and numeric limits.",
        502: "Inference failed. Check the provider or use offline mode.",
      }[r.status] || "Unable to load data. Please retry.",
    );
  return r.json();
}
function Lab({ home = false, sim = false, status = {} }) {
  let shared;
  try {
    shared = JSON.parse(params.get("input"));
    if (typeof shared?.query !== "string") shared = null;
  } catch {}
  if (shared) shared.live = false;
  const initial = shared || {
    query: examples[0],
    ...(sim ? { card: "HDFC", days: 4, budget: 30000, storage: 256 } : {}),
  };
  const [form, set] = useState(initial),
    [answer, show] = useState(),
    [err, error] = useState(""),
    [busy, wait] = useState(true),
    [before, save] = useState(),
    [unsure, note] = useState(false);
  function update(patch) {
    set({ ...form, ...patch });
    note(false);
  }
  useEffect(() => {
    let ctrl = new AbortController();
    wait(true);
    error("");
    let timer = setTimeout(
      async () => {
        try {
          const data = await fetchData("/api/compare", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(form),
            signal: ctrl.signal,
          });
          if (ctrl.signal.aborted) return;
          save(answer);
          show(data);
          if (!home)
            history.replaceState(
              null,
              "",
              location.pathname +
                "?input=" +
                encodeURIComponent(JSON.stringify(form)),
            );
        } catch (e) {
          if (!ctrl.signal.aborted) error(e.message);
        } finally {
          if (!ctrl.signal.aborted) wait(false);
        }
      },
      home ? 0 : sim ? 100 : 400,
    );
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [form]);
  const field = (key, label, options) => (
    <label>
      {label}
      <select
        value={String(form[key] ?? "")}
        onChange={(e) =>
          update({
            [key]:
              { true: true, false: false, "": undefined }[e.target.value] ??
              e.target.value,
          })
        }
      >
        {Object.entries(options).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section className="box lab">
      <div className="bar flex justify-between items-center gap-3">
        <h2 className="flex gap-2 items-center">
          <FlaskConical size={21} />
          {home
            ? "Try a scenario"
            : sim
              ? "Change one condition"
              : "Shopping query"}
        </h2>
        <small>
          <i /> {form.live ? "Live LLM" : "Offline · Deterministic"}
        </small>
      </div>
      {home ? (
        <div className="prompt flex gap-3 items-center">
          <Smartphone size={19} />
          {form.query}
          <a
            className="ml-auto"
            href={
              "/playground?input=" + encodeURIComponent(JSON.stringify(form))
            }
            aria-label="Edit in playground"
          >
            <ArrowUpRight size={19} />
          </a>
        </div>
      ) : (
        <div className="pad">
          <select
            aria-label="Examples"
            value=""
            onChange={(e) => set({ query: e.target.value, live: form.live })}
          >
            <option disabled value="">
              Load an example query
            </option>
            {examples.map((q) => (
              <option key={q}>{q}</option>
            ))}
          </select>
          {form.scenario && (
            <p>Replay · {form.scenario} · restricted inventory</p>
          )}
          <textarea
            aria-label="Shopping query"
            value={form.query}
            maxLength={500}
            onChange={(e) => update({ query: e.target.value })}
          />
          <div className="controls">
            {field("card", "Credit card", {
              "": "From query",
              unknown: "Unknown",
              none: "None",
              HDFC: "HDFC",
              SBI: "SBI",
            })}
            {[
              ["budget", "Budget ₹", 10000000],
              ["days", "Delivery days", 30],
              ["storage", "Minimum GB", 4096],
            ].map(([k, l, max]) => (
              <label key={k}>
                {l}
                <input
                  type="number"
                  min="0"
                  max={max}
                  placeholder="From query"
                  value={form[k] ?? ""}
                  onChange={(e) =>
                    update({
                      [k]: e.target.value === "" ? undefined : +e.target.value,
                    })
                  }
                />
              </label>
            ))}
            {field("member", "Premium", {
              "": "From query",
              true: "Yes",
              false: "No",
            })}
            {field("exchange", "Trade-in", {
              "": "From query",
              true: "Yes",
              false: "No",
            })}
            {field("preference", "Priority", {
              "": "From query",
              price: "Price",
              sound: "Sound",
              battery: "Battery",
              camera: "Camera",
              both: "Battery + camera",
            })}
            {sim && (
              <>
                {field("cashback", "Future rewards", {
                  true: "Included",
                  false: "Removed",
                })}
                {field("compatible", "Bank + coupon", {
                  "": "Store rules",
                  true: "Compatible",
                  false: "Exclusive",
                })}
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2 items-center mt-4">
            <button onClick={() => set({ query: form.query })}>
              Reset controls
            </button>
            {!sim && (
              <button
                disabled={!status.live}
                onClick={() => update({ live: !form.live })}
              >
                {status.live
                  ? form.live
                    ? "Use offline"
                    : "Use live LLM"
                  : "Live LLM unavailable"}
              </button>
            )}
            <button
              className="primary ml-auto"
              onClick={() => set({ ...form })}
            >
              <Play size={14} /> Run again
            </button>
          </div>
          <p>
            Shared links include the query and controls. Live mode sends text to
            the configured provider.
          </p>
          <p>
            Edits rerun automatically. Controls override text. Today is Monday.
            Use a category and numeric constraints.
          </p>
        </div>
      )}
      <div aria-live="polite">
        {busy ? (
          <p className="pad">Comparing offers…</p>
        ) : err ? (
          <p className="pad bad">{err}</p>
        ) : (
          <>
            {unsure && (
              <p className="pad">
                Assuming no card discount until eligibility is confirmed.
              </p>
            )}
            {sim && before && (
              <div className="pad">
                {before.map((a, i) => (
                  <p key={i}>
                    {labels[i]} · {a.offer?.store || a.action} {money(a.price)}{" "}
                    → {answer[i].offer?.store || answer[i].action}{" "}
                    {money(answer[i].price)}{" "}
                    {a.price != null &&
                      answer[i].price != null &&
                      " (" + money(answer[i].price - a.price) + ")"}
                  </p>
                ))}
              </div>
            )}
            <div className="duo">
              {answer.map((a, i) => (
                <Answer
                  key={i}
                  a={a}
                  i={i}
                  compact={home}
                  change={(card, u, category) => {
                    if (category) {
                      set({
                        ...form,
                        query: (category + " " + form.query).slice(0, 500),
                      });
                      return;
                    }
                    update({ card });
                    note(u);
                  }}
                />
              ))}
            </div>
            {answer.every((a) => a.offer) && (
              <p className="pad">
                {answer[0].offer.days > answer[1].intent.days
                  ? "The baseline misses the delivery deadline. "
                  : ""}
                The baseline sorts by advertised price. Agent B applies
                eligibility and delivery rules before ranking.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
const Research = React.lazy(() =>
  import("./research").then((m) => ({ default: m.Research })),
);
const held = (d) => d.rows.filter((r) => r.split === "held");
function Stats({ rows }) {
  return (
    <div className="stats">
      {["A", "B"].map((k, i) => (
        <div key={k}>
          <b>{pct(rows.filter((r) => r[k].success).length / rows.length)}</b>
          {labels[i]} success
        </div>
      ))}
      <div>
        <b>{rows.length}</b>Held-out queries
      </div>
      <div>
        <b>{new Set(rows.map((r) => r.experiment)).size}</b>Experiments
      </div>
    </div>
  );
}
function Home({ rows }) {
  return (
    <>
      <div className="hero">
        <div>
          <div className="eyebrow">
            <span /> Agent evaluation lab
          </div>
          <h1>
            The cheapest
            <br />
            deal isn't always
            <br />
            the <em>cheapest.</em>
          </h1>
          <p>
            We built two shopping agents and tested what happens when discounts,
            preferences and real-world constraints get complicated.
          </p>
          <div className="actions">
            <a className="btn primary" href="/playground">
              Try the experiment <ArrowRight size={18} />
            </a>
            <a className="btn" href="/benchmarks">
              Explore results <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
        <div className="art">
          <Illustration />
        </div>
      </div>
      <Lab home />
      <div className="mt-12">
        <h2>Can AI shopping agents actually find the best deal?</h2>
        <p>
          Offline rules · Synthetic listings · Exact success on held-out tasks
        </p>
        <Stats rows={rows} />
      </div>
    </>
  );
}
function Method({ rows }) {
  return (
    <div className="prose">
      <h2>Hypothesis</h2>
      <p>
        Checking eligibility before ranking should improve exact checkout
        decisions when advertised prices depend on personal benefits.
      </p>
      <figure className="box pad" aria-label="System architecture">
        <code>
          Query + shopper controls → rules or LLM function call → validated
          intent
        </code>
        <div className="duo">
          <article>A · Retrieve → filter variants and stock → rank ads</article>
          <article>
            B · Retrieve → compute totals → filter → compare card states
          </article>
        </div>
        <code>
          Paired answers → independent oracle → JSON + CSV → dashboard
        </code>
      </figure>
      <h2>Two policies, one shelf</h2>
      <p>
        Both agents search by category and minimum capacities. The baseline
        picks the lowest in-stock advertised price within budget. The second
        checks stock, budget and delivery, maximizes requested scores, then
        minimizes checkout cost. IDs break ties. Battery and camera have equal
        weight when combined.
      </p>
      <p>
        Offline rules recognize English categories, numeric limits and weekdays
        from a fixed Monday. Live mode uses separate model calls to select
        structured arguments for each policy. Server-side tools perform every
        calculation. Controls take precedence.
      </p>
      <h2>How checkout works</h2>
      <p>
        Add shipping to list price. Subtract qualifying coupons, eligible 10%
        bank discounts up to the cap, membership and trade-in savings. For
        exclusive coupons use the larger discount. Rewards arrive after 30 days.
        Unknown card compares no credit against HDFC, the designated uncertain
        card. Ask only if the winning listing changes, including a switch to no
        match.
      </p>
      <h2>What counts as correct?</h2>
      <p>
        Seed 813 produces 120 products, 360 listings and 240 cases across five
        categories. Each task has a candidate pool, shopper context and separate
        annotations. An independent enumerator tries allowed discount
        combinations and checks feasibility. Exact success requires the
        reference action, listing and quote. Related paraphrases stay together
        across the 80 development and 160 held-out cases.
      </p>
      <Stats rows={rows} />
      <p>
        These scores measure adherence to synthetic rules. The context-aware
        policy directly implements those rules. Its keyword parser can confuse a
        secondary camera preference with a primary battery requirement. Template
        overlap, repeated products and correlated pairs limit generalization.
        Difficulty describes the experiment family. No evidence here establishes
        real-world performance or measures Save8.
      </p>
      <h2>Reproduce</h2>
      <pre>
        python generate.py{"\n"}python -m pytest{"\n"}python benchmark.py
      </pre>
      <p>
        See the repository README for environment setup. Latencies vary by
        machine. For production, verify terms at checkout, refresh inventory and
        test on independent shopper language with consent.
      </p>
      <a href="/data/offers.json">Inventory ↗</a> ·{" "}
      <a href="/data/cases.json">Cases ↗</a> ·{" "}
      <a href="/benchmarks">All metrics ↗</a>
    </div>
  );
}
function App() {
  const [state, set] = useState(),
    [err, report] = useState("");
  useEffect(() => {
    Promise.all([fetchData("/api/status"), fetchData("/data/offline.json")])
      .then(([status, d]) => set({ status, rows: held(d) }))
      .catch((e) => report(e.message));
  }, []);
  return (
    <>
      <Header />
      <motion.main
        initial={{ opacity: 0.9 }}
        animate={{ opacity: 1 }}
        className="wrap"
      >
        {path && (
          <>
            <div className="eyebrow">
              <span />
              Shopping agent research
            </div>
            <h1>
              {{
                failures: "Failure explorer",
                counterfactual: "Counterfactual lab",
                about: "About this project",
              }[path] || links[path]}
            </h1>
          </>
        )}
        {err ? (
          <p>
            {err} <a href="">Retry</a>
          </p>
        ) : !state ? (
          <p>Loading experiment…</p>
        ) : (
          <React.Suspense fallback={<p>Loading…</p>}>
            {
              {
                "": <Home rows={state.rows} />,
                playground: <Lab status={state.status} />,
                counterfactual: <Lab sim />,
                benchmarks: <Research status={state.status} />,
                failures: <Research fail status={state.status} />,
                methodology: <Method rows={state.rows} />,
                about: (
                  <div className="prose">
                    <blockquote>
                      Shopping agents are increasingly making decisions on our
                      behalf. I wanted to understand how often those decisions
                      hold up when real-world constraints enter the picture.
                    </blockquote>
                    <p>
                      Built independently by Meghna Nair. This project uses
                      fictional offers and has no affiliation with Save8.
                    </p>
                    <a href="https://megzzportfolio.vercel.app/">Portfolio ↗</a>{" "}
                    · <a href="https://github.com/heymegzz">GitHub ↗</a>
                  </div>
                ),
              }[path]
            }
          </React.Suspense>
        )}
      </motion.main>
      <footer className="wrap flex justify-between flex-wrap gap-2">
        <p>Independent research by Meghna Nair</p>
        <p>Synthetic offers · INR · No purchases</p>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
