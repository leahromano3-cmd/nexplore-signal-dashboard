import { useState, useEffect, useCallback } from "react";
import config from "./config";
import "./App.css";

// ─── Google Sheets CSV fetcher ────────────────────────────────────────────────
async function fetchSignals() {
  const url = `https://docs.google.com/spreadsheets/d/${config.SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(config.SHEET_NAME)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load sheet. Check SHEET_ID and sharing settings.");
  const csv = await res.text();
  return parseCSV(csv);
}

function parseCSV(csv) {
  const lines = csv.trim().split("\n");
  if (lines.length < 2) return [];

  // Parse header row
  const headers = lines[0].split(",").map(h => h.replace(/"/g, "").trim());
  const COL = {
    date: headers.indexOf("Signal Date"),
    type: headers.indexOf("Signal Type"),
    state: headers.indexOf("State"),
    org: headers.indexOf("Organization"),
    title: headers.indexOf("Title / Description"),
    amount: headers.indexOf("Amount"),
    program: headers.indexOf("Program / Agency"),
    priority: headers.indexOf("Priority (1-3)"),
    url: headers.indexOf("Source URL"),
  };

  return lines.slice(1).map(line => {
    const cols = parseCSVLine(line);
    return {
      date: cols[COL.date] || "",
      signal_type: cols[COL.type] || "",
      state: cols[COL.state] || "",
      organization: cols[COL.org] || "",
      title: cols[COL.title] || "",
      amount: parseAmount(cols[COL.amount]),
      cfda_title: cols[COL.program] || "",
      priority: parseInt(cols[COL.priority]) || 1,
      source_url: cols[COL.url] || "",
    };
  }).filter(s => s.organization && s.state);
}

function parseCSVLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') {
      inQuotes = !inQuotes;
    } else if (line[i] === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += line[i];
    }
  }
  result.push(current.trim());
  return result;
}

function parseAmount(str) {
  if (!str) return null;
  const n = parseFloat(str.replace(/[$,]/g, ""));
  return isNaN(n) ? null : n;
}

// ─── Formatters ───────────────────────────────────────────────────────────────
function fmtAmount(n) {
  if (!n) return "";
  if (n >= 1e6) return "$" + (Math.round(n / 1e5) / 10) + "M";
  if (n >= 1e3) return "$" + Math.round(n / 1e3) + "K";
  return "$" + Math.round(n).toLocaleString();
}

function fmtDate(d) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch { return d; }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StateBadge({ state }) {
  return <span className={`state-badge state-${state}`}>{state}</span>;
}

function TypeTag({ type }) {
  const map = {
    "Grant Award": ["tag-grant", "Grant"],
    "RFP Posted": ["tag-rfp", "RFP"],
    "Leadership Change": ["tag-leadership", "Leadership"],
    "Federal Opportunity": ["tag-federal", "Federal"],
  };
  const [cls, label] = map[type] || ["tag-grant", type];
  return <span className={`tag ${cls}`}>{label}</span>;
}

function MetricCard({ value, label, color }) {
  return (
    <div className="metric-card">
      <div className={`metric-num ${color || ""}`}>{value}</div>
      <div className="metric-label">{label}</div>
    </div>
  );
}

function BarChart({ title, data, colors }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="chart-card">
      <div className="chart-title">{title}</div>
      {data.map(({ label, value }) => (
        <div key={label} className="bar-row">
          <div className="bar-label">{label}</div>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${Math.round(value / max * 100)}%`, background: colors[label] || "#888" }}
            />
          </div>
          <div className="bar-val">{value}</div>
        </div>
      ))}
    </div>
  );
}

function SignalCard({ signal }) {
  const { state, organization, title, signal_type, amount, cfda_title, date, source_url, priority } = signal;
  return (
    <div className={`signal-card p${priority}`}>
      <StateBadge state={state} />
      <div className="sig-body">
        <div className="sig-org">{organization}</div>
        <div className="sig-title">{title}</div>
        {cfda_title && <div className="sig-program">{cfda_title.slice(0, 60)}</div>}
        <div className="sig-meta">
          <TypeTag type={signal_type} />
          <span className="sig-date">{fmtDate(date)}</span>
          {amount && <span className="sig-amount">{fmtAmount(amount)}</span>}
        </div>
      </div>
      <div className="sig-right">
        {source_url && (
          <a className="source-link" href={source_url} target="_blank" rel="noreferrer">
            Source ↗
          </a>
        )}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRun, setLastRun] = useState(null);
  const [activeStates, setActiveStates] = useState(new Set(config.STATES));
  const [activeType, setActiveType] = useState("all");
  const [activeSort, setActiveSort] = useState("date");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSignals();
      setSignals(data);
      setLastRun(new Date());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (config.REFRESH_MINUTES > 0) {
      const interval = setInterval(load, config.REFRESH_MINUTES * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [load]);

  const filtered = signals
    .filter(s => activeStates.has(s.state))
    .filter(s => activeType === "all" || s.signal_type === activeType)
    .filter(s => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        s.organization.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.cfda_title.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (activeSort === "priority") return b.priority - a.priority;
      if (activeSort === "amount") return (b.amount || 0) - (a.amount || 0);
      return new Date(b.date) - new Date(a.date);
    });

  const highPriority = filtered.filter(s => s.priority === 3);
  const rest = filtered.filter(s => s.priority < 3);

  const totalAmount = filtered.reduce((sum, s) => sum + (s.amount || 0), 0);
  const grantCount = filtered.filter(s => s.signal_type === "Grant Award").length;
  const rfpCount = filtered.filter(s => ["RFP Posted", "Federal Opportunity"].includes(s.signal_type)).length;
  const leaderCount = filtered.filter(s => s.signal_type === "Leadership Change").length;

  const stateColors = { OH: "#BA0C2F", IL: "#003A87", PA: "#062B5B" };
  const typeColors = {
    "Grant Award": "#16a34a",
    "RFP Posted": "#2563eb",
    "Leadership Change": "#d97706",
    "Federal Opportunity": "#7c3aed",
  };

  const stateCounts = config.STATES.map(s => ({
    label: s,
    value: filtered.filter(x => x.state === s).length,
  }));

  const typeCounts = ["Grant Award", "RFP Posted", "Leadership Change", "Federal Opportunity"]
    .map(t => ({ label: t, value: filtered.filter(x => x.signal_type === t).length }))
    .filter(t => t.value > 0);

  function toggleState(s) {
    setActiveStates(prev => {
      const next = new Set(prev);
      if (next.has(s) && next.size > 1) next.delete(s);
      else next.add(s);
      return next;
    });
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="logo">
          <div className="logo-mark">🎯</div>
          <div>
            <div className="logo-name">{config.TITLE}</div>
            <div className="logo-sub">{config.STATES.join(" · ")}</div>
          </div>
        </div>
        <div className="header-right">
          {lastRun && (
            <span className="last-run">
              <span className="pulse" />
              Last updated {lastRun.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
          )}
          <button className="refresh-btn" onClick={load} disabled={loading}>
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <strong>Connection error:</strong> {error}
          <br />
          <small>Check that your SHEET_ID is set in <code>src/config.js</code> and the sheet is shared publicly (view-only).</small>
        </div>
      )}

      {loading && !signals.length ? (
        <div className="loading">Loading signals from Google Sheets…</div>
      ) : (
        <>
          <div className="metrics-row">
            <MetricCard value={filtered.length} label="Total signals" />
            <MetricCard value={highPriority.length} label="High priority" color="red" />
            <MetricCard value={fmtAmount(totalAmount) || "—"} label="Total grant $" color="green" />
            <MetricCard value={grantCount} label="Grant awards" />
            <MetricCard value={rfpCount} label="RFPs posted" color="blue" />
            <MetricCard value={leaderCount} label="Leadership changes" color="amber" />
          </div>

          <div className="charts-row">
            <BarChart title="Signals by state" data={stateCounts} colors={stateColors} />
            <BarChart title="Signals by type" data={typeCounts} colors={typeColors} />
          </div>

          <div className="controls">
            <div className="control-group">
              <span className="ctrl-label">State</span>
              {config.STATES.map(s => (
                <button
                  key={s}
                  className={`state-btn state-${s} ${activeStates.has(s) ? "active" : ""}`}
                  onClick={() => toggleState(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="control-group">
              <span className="ctrl-label">Type</span>
              {[["all", "All"], ["Grant Award", "Grants"], ["RFP Posted", "RFPs"], ["Leadership Change", "Leadership"]].map(([v, l]) => (
                <button
                  key={v}
                  className={`filter-btn ${activeType === v ? "active" : ""}`}
                  onClick={() => setActiveType(v)}
                >
                  {l}
                </button>
              ))}
            </div>
            <div className="control-group">
              <span className="ctrl-label">Sort</span>
              <select className="sort-select" value={activeSort} onChange={e => setActiveSort(e.target.value)}>
                <option value="date">Newest first</option>
                <option value="priority">Priority</option>
                <option value="amount">Amount</option>
              </select>
            </div>
            <div className="control-group search-group">
              <input
                type="text"
                className="search-input"
                placeholder="Search by district or keyword…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="signal-list">
            {highPriority.length > 0 && (
              <>
                <div className="section-label">
                  <span className="priority-dot p3" /> High priority — act now ({highPriority.length})
                </div>
                {highPriority.map((s, i) => <SignalCard key={i} signal={s} />)}
              </>
            )}
            {rest.length > 0 && (
              <>
                {highPriority.length > 0 && (
                  <div className="section-label" style={{ marginTop: "1.5rem" }}>
                    Other signals ({rest.length})
                  </div>
                )}
                {rest.map((s, i) => <SignalCard key={i} signal={s} />)}
              </>
            )}
            {filtered.length === 0 && (
              <div className="empty">No signals match the current filters.</div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
