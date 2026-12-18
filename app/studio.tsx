import { Button } from "../components/ui/button";
import { useState, useEffect, useRef } from "react";
import {
  Activity,
  LayoutDashboard,
  Dumbbell,
  Library,
  CalendarDays,
  Layers,
  ChartNoAxesCombined,
  Settings,
  Plus,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  PanelLeft,
  Star,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  State,
  Session,
  Move,
  stats,
  blank,
  block,
  fresh,
  groups,
  modes,
  day,
  offset,
} from "./model";
const pages = [
  "Dashboard",
  "Workout",
  "Library",
  "History",
  "Templates",
  "Analytics",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Dumbbell,
  Library,
  CalendarDays,
  Layers,
  ChartNoAxesCombined,
  Settings,
];
const fmt = (x: number) =>
  x.toLocaleString("en-US", { maximumFractionDigits: 2 });
const clock = (x: number) =>
  [Math.floor(x / 3600), Math.floor(x / 60) % 60, x % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
function shift(a: any[], i: number, d: number) {
  if (a[i + d]) a.splice(i + d, 0, ...a.splice(i, 1));
}
function select(
  value: string,
  items: string[],
  set: (v: string) => void,
  label: string,
) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function NumberBox({
  value,
  set,
  label,
  integer = false,
}: {
  value: number;
  set: (n: number) => void;
  label: string;
  integer?: boolean;
}) {
  let [raw, R] = useState<string>();
  return (
    <input
      type="number"
      min="0"
      aria-label={label}
      inputMode={integer ? "numeric" : "decimal"}
      step={integer ? 1 : "any"}
      value={raw ?? (+value.toFixed(3) || "")}
      placeholder="0"
      onBlur={() => R(undefined)}
      onChange={(e) => {
        let v = e.target.value,
          n = +v;
        if (n >= 0 && Number.isFinite(n) && (!integer || Number.isInteger(n))) {
          R(v);
          set(n);
        }
      }}
    />
  );
}
export default function Studio({
  data: d,
  save,
  status,
  exit,
  local,
}: {
  data: State;
  save: (s: State) => void;
  status: string;
  exit: (remove?: boolean) => void;
  local: boolean;
}) {
  const [p, P] = useState(0),
    [small, C] = useState(false),
    [q, Q] = useState(""),
    [group, G] = useState("All muscles"),
    [id, I] = useState(""),
    [range, R] = useState("All time"),
    [from, F] = useState(""),
    [to, T] = useState(""),
    [metric, M] = useState("Volume"),
    [bars, B] = useState(false),
    [dots, H] = useState(true),
    [month, A] = useState(day().slice(0, 7)),
    [date, J] = useState(""),
    [cal, K] = useState(true),
    [edit, E] = useState<Move>(),
    [plan, L] = useState<Session>(),
    [fav, V] = useState(false),
    [now, N] = useState(Date.now()),
    [rest, Z] = useState(0),
    [bucket, Y] = useState("Daily"),
    [pick, W] = useState("");
  const start = useRef(0);
  useEffect(() => {
    let t = setInterval(() => N(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  function go(n: number, x = "") {
    P(n);
    I(x);
    Q("");
    G("All muscles");
    J("");
    M("Volume");
    V(false);
    W("");
    window.scrollTo(0, 0);
  }
  function update(a: Partial<State>) {
    save({ ...d, ...a });
  }
  const unit = d.lb ? "lb" : "kg",
    k = d.lb ? 1 / 0.45359237 : 1,
    weight = (v: number) => fmt(v * k) + " " + unit,
    move = (x: string) => d.moves.find((m) => m.id === x)!,
    w = d.draft,
    template = p === 4,
    cur = template ? plan : w;
  const logs = [...d.logs].sort((a, b) => b.date.localeCompare(a.date)),
    all = (s: Session) => stats(s, d.moves),
    history = (x: string) =>
      logs.filter((s) => s.blocks.some((b) => b.id === x)),
    matches = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  const elapsed = () =>
    start.current
      ? Math.max(0, Math.floor((Date.now() - start.current) / 1000))
      : 0;
  function launch(s = blank(), copy = false) {
    if (w) {
      go(1);
      return;
    }
    let a = structuredClone(s);
    if (copy) {
      a.id = crypto.randomUUID();
      a.date = day();
      a.seconds = 0;
      a.blocks.forEach((b) => b.sets.forEach((r) => (r.done = false)));
    }
    start.current = a.draft || copy ? Date.now() : 0;
    a.draft = true;
    update({ draft: a });
    go(1);
  }
  function change(fn: (a: Session) => void) {
    let a = structuredClone(cur!);
    fn(a);
    if (template) L(a);
    else {
      const delta = elapsed();
      a.seconds += delta;
      if (start.current) start.current += delta * 1000;
      update({ draft: a });
    }
  }
  function finish() {
    let a = { ...cur!, draft: false };
    if (!a.name.trim() || !a.blocks.length || !a.date)
      return alert("Enter a name, date and at least one exercise.");
    if (template) {
      update({ plans: [a, ...d.plans.filter((b) => b.id !== a.id)] });
      L(undefined);
      return;
    }
    if (
      !all(a).sets ||
      a.blocks.some((b) => b.sets.some((r) => r.done && !r.reps))
    )
      return alert(
        "Complete a working set and enter reps or seconds for every checked set.",
      );
    a.seconds += elapsed();
    start.current = 0;
    update({
      logs: [a, ...logs.filter((b) => b.id !== a.id)],
      draft: undefined,
    });
    go(3);
  }
  function routine(s: Session) {
    L({ ...structuredClone(s), id: crypto.randomUUID(), seconds: 0 });
    go(4);
  }
  const custom = () =>
    E({
      id: crypto.randomUUID(),
      custom: true,
      name: "",
      mode: modes[0],
      group: groups[0],
      gear: "",
      secondary: "",
      note: "",
    });
  function saveMove(m: Move) {
    update({ moves: [m, ...d.moves.filter((x) => x.id !== m.id)] });
    E(undefined);
  }
  const actions = (i: number, size: number, fn: (n: number) => void) => (
    <div className="row">
      <button title="Move up" disabled={!i} onClick={() => fn(-1)}>
        <ChevronUp />
      </button>
      <button title="Move down" disabled={i === size - 1} onClick={() => fn(1)}>
        <ChevronDown />
      </button>
      <button title="Remove" onClick={() => fn(0)}>
        <Trash2 />
      </button>
    </div>
  );
  const editor = cur && (
    <>
      <section>
        <div className="row">
          <input
            aria-label="Session name"
            value={cur.name}
            onChange={(e) => change((a) => (a.name = e.target.value))}
          />
          {!template && (
            <>
              <input
                type="date"
                aria-label="Workout date"
                max={day()}
                value={cur.date}
                onChange={(e) => change((a) => (a.date = e.target.value))}
              />
              <button
                onClick={() => {
                  if (start.current) {
                    change(() => {});
                    start.current = 0;
                  } else start.current = Date.now();
                  N(Date.now());
                }}
              >
                {start.current ? "Pause" : "Resume"}{" "}
                {clock(cur.seconds + elapsed())}
              </button>
              <button onClick={() => Z(rest > now ? 0 : Date.now() + 60000)}>
                {rest > now
                  ? "Cancel rest " + Math.ceil((rest - now) / 1000) + "s"
                  : "Rest 60s"}
              </button>
            </>
          )}
        </div>
        <input
          className="w-full"
          placeholder="Session notes"
          value={cur.note}
          onChange={(e) => change((a) => (a.note = e.target.value))}
        />
      </section>
      {cur.blocks.map((b, i) => {
        let m = move(b.id),
          prev = history(b.id).find(
            (x) => x.id !== cur.id && x.date <= cur.date,
          ),
          timed = m.mode === "Timed",
          load = !timed && m.mode !== "Bodyweight",
          weighted = ["Weighted", "Per side"].includes(m.mode);
        return (
          <section key={b.id}>
            <div className="row">
              <h2>{m.name}</h2>
              {actions(i, cur.blocks.length, (n) =>
                change((a) => {
                  if (n) shift(a.blocks, i, n);
                  else a.blocks.splice(i, 1);
                }),
              )}
            </div>
            <p>
              {m.mode} · {m.note}{" "}
              {m.mode === "Per side"
                ? "Enter one side. Totals include both."
                : ""}
            </p>
            {prev && (
              <p>
                Previous · {prev.date} · {summary(prev, b.id)}
              </p>
            )}
            {b.sets.map((r, j) => {
              function patch(values: object) {
                change((a) => Object.assign(a.blocks[i].sets[j], values));
              }
              return (
                <div className="row set" key={j}>
                  <b>{j + 1}</b>
                  {load && (
                    <label>
                      {m.mode === "Assisted" ? "Assist " : ""}
                      {unit}
                      <NumberBox
                        label="Load"
                        value={r.kg * k}
                        set={(n) => patch({ kg: n / k })}
                      />
                    </label>
                  )}
                  <label>
                    {timed ? "Seconds" : "Reps"}
                    <NumberBox
                      integer
                      label={timed ? "Seconds" : "Reps"}
                      value={r.reps}
                      set={(n) => patch({ reps: n })}
                    />
                  </label>
                  {weighted && (
                    <span>
                      {weight(r.kg * r.reps * (m.mode === "Per side" ? 2 : 1))}
                    </span>
                  )}
                  <label>
                    <input
                      type="checkbox"
                      checked={r.warm}
                      onChange={() => patch({ warm: !r.warm })}
                    />{" "}
                    Warm-up
                  </label>
                  {!template && (
                    <label>
                      <input
                        type="checkbox"
                        checked={r.done}
                        onChange={() => patch({ done: !r.done })}
                      />{" "}
                      Done
                    </label>
                  )}
                  <button
                    title="Duplicate set"
                    onClick={() =>
                      change((a) =>
                        a.blocks[i].sets.splice(j + 1, 0, {
                          ...r,
                          done: false,
                        }),
                      )
                    }
                  >
                    <Copy />
                  </button>
                  {actions(j, b.sets.length, (n) =>
                    change((a) => {
                      let rows = a.blocks[i].sets;
                      if (n) shift(rows, j, n);
                      else rows.splice(j, 1);
                    }),
                  )}
                </div>
              );
            })}
            <button
              onClick={() => change((a) => a.blocks[i].sets.push(fresh()))}
            >
              ＋ Add set
            </button>{" "}
            {!template && weighted && weight(stats(cur, d.moves, b.id).volume)}
          </section>
        );
      })}
      <section>
        <div className="row">
          <select
            aria-label="Add exercise"
            value=""
            onChange={(e) =>
              change((a) => a.blocks.push(block(e.target.value)))
            }
          >
            <option disabled value="">
              ＋ Add exercise
            </option>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {d.moves
                  .filter(
                    (m) =>
                      !m.hidden &&
                      m.group === g &&
                      !cur.blocks.some((b) => b.id === m.id),
                  )
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <button onClick={custom}>New exercise</button>
        </div>
        <div className="row">
          {!template && <h2>{weight(all(cur).volume)}</h2>}
          <button className="red" onClick={finish}>
            {template ? "Save template" : "Finish workout"}
          </button>
          {!template && (
            <>
              <button
                onClick={() => {
                  change(() => {});
                  start.current = 0;
                  go(0);
                }}
              >
                Save draft
              </button>
              <button onClick={() => routine(cur)}>Make template</button>
            </>
          )}
          <button
            onClick={() => {
              if (confirm("Discard edits?")) {
                if (template) L(undefined);
                else {
                  update({ draft: undefined });
                  go(0);
                }
              }
            }}
          >
            Discard
          </button>
        </div>
      </section>
    </>
  );
  function summary(s: Session, x: string) {
    let m = move(x);
    return s.blocks
      .find((b) => b.id === x)
      ?.sets.map(
        (r) =>
          (r.done ? "" : "Pending ") +
          (r.warm ? "Warm-up " : "") +
          (m.mode === "Timed"
            ? r.reps + "s"
            : (m.mode === "Bodyweight"
                ? ""
                : weight(r.kg) +
                  (m.mode === "Assisted" ? " assist" : "") +
                  " × ") +
              r.reps +
              (m.mode === "Per side" ? " each" : "")),
      )
      .join(" / ");
  }
  const ranges = [
    "All time",
    "7 days",
    "30 days",
    "90 days",
    "6 months",
    "1 year",
    "Custom",
  ];
  let cutoff = new Date();
  if (range === "6 months" || range === "1 year")
    cutoff.setMonth(cutoff.getMonth() - (range === "1 year" ? 12 : 6));
  let min =
    range === "Custom"
      ? from
      : range === "All time"
        ? ""
        : range.endsWith("days")
          ? offset(1 - parseInt(range))
          : day(cutoff);
  const filtered = (id ? history(id) : logs).filter(
    (s) => s.date >= min && (range !== "Custom" || !to || s.date <= to),
  );
  const filter = (
    <div className="row">
      {select(range, ranges, R, "Date range")}
      {range === "Custom" && (
        <>
          <input
            type="date"
            aria-label="From"
            value={from}
            onChange={(e) => F(e.target.value)}
          />
          <input
            type="date"
            aria-label="To"
            value={to}
            onChange={(e) => T(e.target.value)}
          />
        </>
      )}
    </div>
  );
  const search = (
    <div className="row">
      <input
        placeholder="Search"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {select(group, ["All muscles", ...groups], G, "Muscle group")}
    </div>
  );
  let series = filtered.map((s) => ({ s, ...stats(s, d.moves, id) }));
  const total = series.reduce((a, b) => a + b.volume, 0),
    duration = filtered.filter((s) => s.seconds);
  const unique = Array.from(
    new Set(
      filtered.flatMap((s) =>
        s.blocks.filter((b) => stats(s, d.moves, b.id).sets).map((b) => b.id),
      ),
    ),
  );
  const metrics = ["Volume", "Max load", "Reps", "Working sets", "Time"],
    suffix = metrics.indexOf(metric) < 2 ? unit : metric === "Time" ? "s" : "";
  let chart: { date: string; value: number }[] = [];
  for (let t of [...series].reverse()) {
    let date = t.s.date,
      value = [t.volume * k, t.max * k, t.reps, t.sets, t.time][
        metrics.indexOf(metric)
      ];
    if (!id) {
      if (bucket === "Monthly") date = date.slice(0, 7);
      if (bucket === "Weekly")
        date = offset(-((new Date(date + "T12:00").getDay() + 6) % 7), date);
      let last = chart.at(-1);
      if (last?.date === date) {
        last.value += value;
        continue;
      }
    }
    chart.push({ date, value });
  }
  function plot(rows: typeof chart, bar: boolean, u: string) {
    return rows.length ? (
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={rows} margin={{ top: 18, right: 18 }}>
          <CartesianGrid vertical={false} stroke="#29292c" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11 }}
            stroke="#969699"
            minTickGap={25}
          />
          <YAxis width={60} stroke="#969699" tick={{ fontSize: 11 }} />
          <Tooltip
            contentStyle={{ background: "#19191b", border: "1px solid #444" }}
            cursor={{ stroke: "#555", fill: "#ffffff08" }}
            formatter={(v) => [
              fmt(Number(v)) + " " + u,
              bar && u === "sets" ? "Working sets" : metric,
            ]}
          />
          {bar ? (
            <Bar dataKey="value" maxBarSize={45} fill="#ed304d" />
          ) : (
            <Line
              dataKey="value"
              stroke="#ff3754"
              strokeWidth={3}
              dot={dots || rows.length === 1}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    ) : (
      <p>Finish a workout in this period to see the chart.</p>
    );
  }
  const graph = (
    <section>
      <div className="row">
        <h2>
          {id ? "Session performance" : "Training volume"}{" "}
          {suffix && "· " + suffix}
        </h2>
        {id
          ? select(metric, metrics, M, "Metric")
          : select(bucket, ["Daily", "Weekly", "Monthly"], Y, "Interval")}
        <button onClick={() => B(!bars)}>
          {bars ? "Line chart" : "Bar chart"}
        </button>
        {!bars && (
          <label>
            <input type="checkbox" checked={dots} onChange={() => H(!dots)} />{" "}
            Points
          </label>
        )}
      </div>
      {plot(chart, bars, suffix)}
      <p>
        Volume counts external load on completed working sets. Bodyweight,
        assistance and time are tracked separately.
      </p>
    </section>
  );
  function comparison(i: number) {
    let a = series[i],
      b = series[i + 1];
    return b
      ? "Previous " +
          weight(b.volume) +
          " · " +
          (b.volume
            ? fmt(100 * (a.volume / b.volume - 1)) + "% change"
            : "Change unavailable")
      : "";
  }
  const records = (
    <section>
      <h2>Personal records · load</h2>
      {unique.map((x) => {
        let best = 0;
        let records = [...filtered].reverse().flatMap((s) => {
          let v = stats(s, d.moves, x).max;
          if (v <= best) return [];
          best = v;
          return [s.date + " · " + weight(v)];
        });
        return best ? (
          <details key={x}>
            <summary>
              {move(x).name} · {weight(best)}
            </summary>
            {records.reverse().map((r, i) => (
              <p key={i}>{r}</p>
            ))}
          </details>
        ) : null;
      })}
      {!series.some((a) => a.max) && <p>No weighted sets in this period.</p>}
    </section>
  );
  const calendar = (
    <section>
      <div className="row">
        <h2>Calendar</h2>
        <input
          type="month"
          aria-label="Calendar month"
          value={month}
          onChange={(e) => {
            if (e.target.value) A(e.target.value);
          }}
        />
      </div>
      <div className="days">
        {"SMTWTFS".split("").map((v, i) => (
          <span key={i}>{v}</span>
        ))}
        {Array.from({ length: 31 }, (_, i) => {
          let x = month + "-" + String(i + 1).padStart(2, "0");
          return day(new Date(x + "T12:00")) === x ? (
            <button
              key={x}
              style={{
                gridColumnStart: i
                  ? undefined
                  : new Date(x + "T12:00").getDay() + 1,
              }}
              className={
                date === x
                  ? "red"
                  : filtered.some((s) => s.date === x)
                    ? "marked"
                    : ""
              }
              onClick={() => {
                if (p !== 3) go(3);
                J(x === date ? "" : x);
              }}
            >
              {i + 1}
            </button>
          ) : null;
        })}
      </div>
    </section>
  );
  function list(items: Session[]) {
    return items.length ? (
      items.map((s) => (
        <details key={s.id}>
          <summary>
            {s.date}　{s.name} · {weight(stats(s, d.moves, id).volume)}
          </summary>
          <p>
            {clock(s.seconds)} · {s.note}
          </p>
          {s.blocks.map((b) => (
            <div key={b.id}>
              <button onClick={() => go(7, b.id)}>{move(b.id).name}</button>{" "}
              {summary(s, b.id)}
            </div>
          ))}
          <div className="row">
            <button disabled={!!w} onClick={() => launch(s)}>
              Edit
            </button>
            <button disabled={!!w} onClick={() => launch(s, true)}>
              Duplicate
            </button>
            <button onClick={() => routine(s)}>Make template</button>
            <button
              disabled={w?.id === s.id}
              onClick={() => {
                if (confirm("Delete this workout permanently?"))
                  update({ logs: logs.filter((t) => t.id !== s.id) });
              }}
            >
              Delete
            </button>
          </div>
        </details>
      ))
    ) : (
      <p>No sessions found.</p>
    );
  }
  function csv() {
    let rows = [
      [
        "Date",
        "Workout",
        "Duration s",
        "Notes",
        "Exercise",
        "Group",
        "Method",
        "Set",
        "kg or assistance kg",
        "Reps per entry",
        "Seconds",
        "Warmup",
        "Completed",
        "Volume kg",
      ],
      ...logs.flatMap((s) =>
        s.blocks.flatMap((b) =>
          b.sets.map((r, i) => [
            s.date,
            s.name,
            s.seconds,
            s.note,
            move(b.id).name,
            move(b.id).group,
            move(b.id).mode,
            i + 1,
            r.kg,
            move(b.id).mode === "Timed" ? "" : r.reps,
            move(b.id).mode === "Timed" ? r.reps : "",
            r.warm,
            r.done,
            stats({ ...s, blocks: [{ id: b.id, sets: [r] }] }, d.moves).volume,
          ]),
        ),
      ),
    ];
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          rows
            .map((row) =>
              row
                .map(
                  (v) =>
                    '"' +
                    String(v)
                      .replace(/^[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "forge.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const plans = d.plans.map((s) => (
    <section key={s.id}>
      <h2>{s.name}</h2>
      <p>{s.blocks.map((b) => move(b.id).name).join(" · ")}</p>
      <div className="row">
        <button disabled={!!w} className="red" onClick={() => launch(s, true)}>
          Start
        </button>
        <button
          onClick={() => {
            L(structuredClone(s));
            go(4);
          }}
        >
          Edit
        </button>
        <button
          onClick={() => {
            if (confirm("Remove template?"))
              update({ plans: d.plans.filter((v) => v.id !== s.id) });
          }}
        >
          Delete
        </button>
      </div>
    </section>
  ));
  return (
    <div className={small ? "shell mini" : "shell"}>
      <nav>
        <strong>
          <Activity /> <span>FORGE</span>
        </strong>
        {pages.map((x, i) => {
          let Icon = icons[i];
          return (
            <button
              key={x}
              title={x}
              className={(p === 7 ? 2 : p) === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              <span>{x}</span>
            </button>
          );
        })}
        <button title="Toggle sidebar" onClick={() => C(!small)}>
          <PanelLeft />
        </button>
      </nav>
      <main key={p}>
        <header className="row">
          <div>
            <small>
              {local ? "LOCAL JOURNAL" : "PRIVATE JOURNAL"} / {day()}
            </small>
            <h1>
              {id ? move(id).name : pages[p]}
              {!p && d.name ? " · " + d.name : ""}
            </h1>
          </div>
          {p !== 1 && (
            <Button onClick={() => launch()}>
              <Plus />
              {w ? "Resume draft" : "Start workout"}
            </Button>
          )}
        </header>
        <div role="status">
          {status}
          {status.startsWith("Unsaved") && (
            <button onClick={() => save(d)}>Retry</button>
          )}
        </div>
        {[0, 3, 5, 7].includes(p) && filter}
        {[0, 5, 7].includes(p) && (
          <>
            <div className="tiles">
              {[
                ["Sessions", filtered.length],
                ["Volume", weight(total)],
                [
                  id ? "Working sets" : "Exercises",
                  id ? series.reduce((n, x) => n + x.sets, 0) : unique.length,
                ],
                [
                  "Avg. duration",
                  duration.length
                    ? clock(
                        Math.round(
                          duration.reduce((a, s) => a + s.seconds, 0) /
                            duration.length,
                        ),
                      )
                    : "—",
                ],
              ].map(([x, v]) => (
                <section key={x}>
                  <small>{x}</small>
                  <h2>{v}</h2>
                </section>
              ))}
            </div>
            {graph}
            {!id && (
              <div className="split">
                {[7, 30].map((n) => {
                  let a = series.filter((x) => x.s.date >= offset(1 - n));
                  return (
                    <section key={n}>
                      <small>Last {n} days within selection</small>
                      <h2>
                        {a.length} sessions ·{" "}
                        {weight(a.reduce((t, x) => t + x.volume, 0))}
                      </h2>
                    </section>
                  );
                })}
              </div>
            )}
            {p === 5 && (
              <section>
                <h2>Working sets by primary muscle</h2>
                {plot(
                  groups
                    .map((g) => ({
                      date: g,
                      value: unique
                        .filter((x) => move(x).group === g)
                        .reduce(
                          (a, x) =>
                            a +
                            filtered.reduce(
                              (t, s) => t + stats(s, d.moves, x).sets,
                              0,
                            ),
                          0,
                        ),
                    }))
                    .filter((x) => x.value),
                  true,
                  "sets",
                )}
                <button onClick={csv}>Export all sessions · CSV</button>
              </section>
            )}
            {p === 7 && (
              <section>
                <p>
                  {move(id).mode} · {move(id).note}
                </p>
                {series.map((a, i) => (
                  <p key={a.s.id}>
                    {a.s.date} · {weight(a.volume)} · {a.reps} reps · {a.time}
                    s　{comparison(i)}
                  </p>
                ))}
              </section>
            )}
            <div className="split">
              {p === 0 && calendar}
              {records}
              {p !== 7 && (
                <section>
                  <h2>Recent exercises</h2>
                  {unique.map((x) => (
                    <div key={x}>
                      <button onClick={() => go(7, x)}>{move(x).name} ↗</button>{" "}
                      {summary(
                        filtered.find((s) => s.blocks.some((b) => b.id === x))!,
                        x,
                      )}
                    </div>
                  ))}
                </section>
              )}
            </div>
            <section>
              <h2>{p ? "Session history" : "Recent activity"}</h2>
              <p>{series.length ? comparison(0) : ""}</p>
              {list(p ? filtered : filtered.slice(0, 5))}
            </section>
          </>
        )}
        {p === 1 &&
          (w ? (
            editor
          ) : (
            <>
              <button className="red" onClick={() => launch()}>
                Empty workout
              </button>
              {plans}
            </>
          ))}
        {p === 4 &&
          (plan ? (
            editor
          ) : (
            <>
              <button className="red" onClick={() => L(blank())}>
                ＋ New template
              </button>
              {plans}
            </>
          ))}
        {p === 3 && (
          <>
            {search}
            <div className="row">
              <select
                aria-label="Exercise"
                value={pick}
                onChange={(e) => W(e.target.value)}
              >
                <option value="">All exercises</option>
                {d.moves.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button onClick={() => K(!cal)}>
                {cal ? "List only" : "Show calendar"}
              </button>
              {date && <button onClick={() => J("")}>{date} ×</button>}
            </div>
            {cal && calendar}
            <section>
              {w && (
                <p>
                  Finish or discard the current draft before editing or
                  duplicating.
                </p>
              )}
              {list(
                filtered.filter(
                  (s) =>
                    (!date || s.date === date) &&
                    matches(
                      [
                        s.name,
                        s.note,
                        ...s.blocks.map((b) => move(b.id).name),
                      ].join(" "),
                    ) &&
                    s.blocks.some(
                      (b) =>
                        (!pick || pick === b.id) &&
                        (group === "All muscles" || move(b.id).group === group),
                    ),
                ),
              )}
            </section>
          </>
        )}
        {p === 2 && (
          <>
            {search}
            <div className="row">
              <button onClick={custom}>＋ New exercise</button>
              <button onClick={() => V(!fav)}>
                {fav ? "Show all" : "Favourites"}
              </button>
            </div>
            {groups.map((g) => {
              let items = d.moves.filter(
                (m) =>
                  matches(m.name + " " + m.gear) &&
                  (!fav || m.fav) &&
                  m.group === g &&
                  (g === group || group === "All muscles"),
              );
              return items.length ? (
                <section key={g}>
                  <h2>{g}</h2>
                  {items.map((m) => (
                    <div className="row set" key={m.id}>
                      <button
                        title="Favourite"
                        onClick={() => saveMove({ ...m, fav: !m.fav })}
                      >
                        <Star fill={m.fav ? "crimson" : "none"} />
                      </button>
                      <button onClick={() => go(7, m.id)}>{m.name} ↗</button>
                      <span>
                        {m.gear} · {m.mode} · Secondary {m.secondary}{" "}
                        {m.hidden ? "· Archived" : ""}
                      </span>
                      <button onClick={() => E(m)}>Edit</button>
                    </div>
                  ))}
                </section>
              ) : null;
            })}
          </>
        )}
        {p === 6 && (
          <section>
            <h2>Profile</h2>
            <input
              placeholder="Display name"
              value={d.name}
              onChange={(e) => update({ name: e.target.value })}
            />
            {select(
              unit,
              ["kg", "lb"],
              (v) => update({ lb: v === "lb" }),
              "Units",
            )}
            <p>
              {local
                ? "This journal is stored in this browser."
                : "Reload to fetch changes made on another device."}
            </p>
            <div className="row">
              <button onClick={csv}>Export CSV</button>
              <button onClick={() => exit()}>
                {local ? "Close" : "Log out"}
              </button>
              <button onClick={() => exit(true)}>
                {local ? "Clear local journal" : "Delete account"}
              </button>
            </div>
          </section>
        )}
      </main>
      {edit && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => E(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (edit.name.trim()) saveMove(edit);
            }}
          >
            <h2>Exercise details</h2>
            {edit.custom && (
              <>
                {(["name", "gear", "secondary"] as const).map((x) => (
                  <label key={x}>
                    {x}
                    <input
                      required={x === "name"}
                      value={edit[x]}
                      onChange={(e) => E({ ...edit, [x]: e.target.value })}
                    />
                  </label>
                ))}
                {!history(edit.id).length &&
                ![...d.plans, ...(w ? [w] : []), ...(plan ? [plan] : [])].some(
                  (s) => s.blocks.some((b) => b.id === edit.id),
                ) ? (
                  <>
                    {select(
                      edit.group,
                      groups,
                      (v) => E({ ...edit, group: v }),
                      "Primary muscle",
                    )}
                    {select(
                      edit.mode,
                      modes,
                      (v) => E({ ...edit, mode: v }),
                      "Tracking",
                    )}
                  </>
                ) : (
                  <p>Tracking and group locked while in use.</p>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={!!edit.hidden}
                    onChange={() => E({ ...edit, hidden: !edit.hidden })}
                  />{" "}
                  Archive
                </label>
              </>
            )}
            <input
              placeholder="Personal notes"
              value={edit.note}
              onChange={(e) => E({ ...edit, note: e.target.value })}
            />
            <button className="red">Save exercise</button>
            <button type="button" onClick={() => E(undefined)}>
              Cancel
            </button>
          </form>
        </dialog>
      )}
    </div>
  );
}
