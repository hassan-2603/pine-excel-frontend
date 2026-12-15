import React, { useEffect, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { api, DashboardData, LiveIndicesResponse } from "../services/api";
import { EmergencyControls } from "../components/EmergencyControls";
import { LiveIndexCharts } from "../components/LiveIndexCharts";

interface Props {
  dashboard: DashboardData | null;
  indices: LiveIndicesResponse | null;
  onRefresh: () => void;
}

type DaySummary = {
  date: string;
  realized_pnl: string;
  charges: string;
  net_pnl: string;
  trade_count: number;
};

type DayReport = Awaited<ReturnType<typeof api.getTradesByDate>>;

function formatYmd(year: number, monthIdx: number, day: number): string {
  const m = String(monthIdx + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export const MainDashboard: React.FC<Props> = ({ dashboard, indices, onRefresh }) => {
  const [replayPrice, setReplayPrice] = useState("24900");
  const [replayLog, setReplayLog] = useState<string>("");

  // Calendar state
  const now = new Date();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [calendarMap, setCalendarMap] = useState<Record<string, DaySummary>>({});
  const [dayReport, setDayReport] = useState<DayReport | null>(null);
  const [loadingDay, setLoadingDay] = useState(false);

  useEffect(() => {
    if (!calendarOpen) return;
    api
      .getCalendarSummary()
      .then((rows) => {
        const map: Record<string, DaySummary> = {};
        for (const r of rows) map[r.date] = r;
        setCalendarMap(map);
      })
      .catch(() => {});
  }, [calendarOpen]);

  const handleSelectDate = async (ymd: string) => {
    setSelectedDate(ymd);
    setLoadingDay(true);
    try {
      const data = await api.getTradesByDate(ymd);
      setDayReport(data);
    } catch {
      setDayReport(null);
    } finally {
      setLoadingDay(false);
    }
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const sendReplayTick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashboard) return;
    try {
      const res = await api.replayTicks([
        {
          symbol: dashboard.selected_instrument,
          price: replayPrice,
          timestamp: new Date().toISOString().replace("Z", "+05:30"),
        },
      ]);
      setReplayLog(`Processed tick ${replayPrice}: ${JSON.stringify(res.actions)}`);
      onRefresh();
    } catch (err) {
      setReplayLog(`Error: ${(err as Error).message}`);
    }
  };

  if (!dashboard) {
    return <div className="card">Loading trading terminal telemetry...</div>;
  }

  const pnlNum = Number(dashboard.total_daily_pnl || 0);
  const realizedNum = Number(dashboard.realized_pnl || 0);
  const unrealizedNum = Number(dashboard.unrealized_pnl || 0);

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return (
    <>
      {dashboard.suspended_reason && (
        <div className="alert-banner">
          <span><strong>ENGINE SUSPENDED:</strong> {dashboard.suspended_reason}</span>
        </div>
      )}

      {/* Calendar Trigger Bar on Dashboard */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div className="card-title" style={{ marginBottom: 2 }}>Trade &amp; P&amp;L Calendar</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {selectedDate
                ? `Showing trades and P&L for ${selectedDate}`
                : "Click the calendar to choose a date and view all trades and P&L for that day."}
            </div>
          </div>
          <button
            type="button"
            className="btn primary"
            onClick={() => setCalendarOpen((o) => !o)}
          >
            <CalendarIcon size={14} /> {calendarOpen ? "Hide Calendar" : "Open Calendar"}
          </button>
        </div>

        {calendarOpen && (
          <div className="calendar-panel">
            <div className="calendar-header">
              <button type="button" className="btn" onClick={prevMonth} aria-label="Previous month">
                <ChevronLeft size={14} />
              </button>
              <strong style={{ fontSize: 13 }}>{monthLabel}</strong>
              <button type="button" className="btn" onClick={nextMonth} aria-label="Next month">
                <ChevronRight size={14} />
              </button>
            </div>

            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} className="calendar-weekday">{d}</div>
              ))}
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1;
                const ymd = formatYmd(viewYear, viewMonth, day);
                const summary = calendarMap[ymd];
                const isSelected = selectedDate === ymd;
                return (
                  <button
                    key={ymd}
                    type="button"
                    className={`calendar-day ${isSelected ? "selected" : ""} ${summary ? "has-trades" : ""}`}
                    onClick={() => handleSelectDate(ymd)}
                  >
                    <span className="mono">{day}</span>
                    {summary && (
                      <span className={`calendar-day-pnl mono ${Number(summary.net_pnl) >= 0 ? "pos-text" : "neg-text"}`}>
                        {summary.trade_count}T
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {selectedDate && (
          <div className="day-report-box">
            {loadingDay ? (
              <div style={{ color: "var(--text-muted)" }}>Loading trades for {selectedDate}...</div>
            ) : dayReport ? (
              <>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", marginBottom: 10 }}>
                  <span className="mono"><strong>Date:</strong> {dayReport.date}</span>
                  <span className="mono"><strong>Trades:</strong> {dayReport.trade_count}</span>
                  <span className="mono"><strong>Realized P&amp;L:</strong> ₹{dayReport.realized_pnl}</span>
                  <span className="mono"><strong>Charges:</strong> ₹{dayReport.charges}</span>
                  <span className={`mono ${Number(dayReport.net_pnl) >= 0 ? "pos-text" : "neg-text"}`}>
                    <strong>Net P&amp;L:</strong> ₹{dayReport.net_pnl}
                  </span>
                </div>
                {dayReport.trades.length === 0 ? (
                  <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
                    No trades recorded on {dayReport.date}.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Trade ID</th>
                          <th>Entry Time</th>
                          <th>Exit Time</th>
                          <th>Contract</th>
                          <th>Dir</th>
                          <th>Qty</th>
                          <th>Entry</th>
                          <th>Exit</th>
                          <th>Targets Hit</th>
                          <th>SL Moves</th>
                          <th>Reason</th>
                          <th>Net P&amp;L</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayReport.trades.map((t) => (
                          <tr key={t.trade_id}>
                            <td className="mono">{t.trade_id}</td>
                            <td className="mono">{new Date(t.entry_time).toLocaleTimeString("en-IN")}</td>
                            <td className="mono">{t.exit_time ? new Date(t.exit_time).toLocaleTimeString("en-IN") : "OPEN"}</td>
                            <td className="mono">{t.contract_symbol}</td>
                            <td>
                              <span className={`badge ${t.direction === "BUY" ? "pos" : "neg"}`}>{t.direction}</span>
                            </td>
                            <td className="mono">{t.quantity}</td>
                            <td className="mono">{t.entry_price}</td>
                            <td className="mono">{t.exit_price ?? "—"}</td>
                            <td className="mono">{t.targets_hit.length ? t.targets_hit.join(" → ") : "0"}</td>
                            <td className="mono">{t.sl_moves}</td>
                            <td>{t.exit_reason ?? t.status}</td>
                            <td className={`mono ${Number(t.net_pnl) >= 0 ? "pos-text" : "neg-text"}`} style={{ fontWeight: 700 }}>
                              ₹{t.net_pnl}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div style={{ color: "var(--text-muted)" }}>Unable to load trades for {selectedDate}.</div>
            )}
          </div>
        )}
      </div>

      <div className="kpi-grid">
        <div className={`card ${pnlNum > 0 ? "card-pnl-pos" : pnlNum < 0 ? "card-pnl-neg" : ""}`}>
          <div className="card-title">Total Daily P&amp;L</div>
          <div className={`kpi-value mono ${pnlNum > 0 ? "pos-text" : pnlNum < 0 ? "neg-text" : ""}`}>
            {pnlNum > 0 ? "+" : ""}₹{pnlNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className={`card ${realizedNum > 0 ? "card-pnl-pos" : realizedNum < 0 ? "card-pnl-neg" : ""}`}>
          <div className="card-title">Realized P&amp;L</div>
          <div className={`kpi-value mono ${realizedNum > 0 ? "pos-text" : realizedNum < 0 ? "neg-text" : ""}`}>
            {realizedNum > 0 ? "+" : ""}₹{realizedNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className={`card ${unrealizedNum > 0 ? "card-pnl-pos" : unrealizedNum < 0 ? "card-pnl-neg" : ""}`}>
          <div className="card-title">Unrealized P&amp;L</div>
          <div className={`kpi-value mono ${unrealizedNum > 0 ? "pos-text" : unrealizedNum < 0 ? "neg-text" : ""}`}>
            {unrealizedNum > 0 ? "+" : ""}₹{unrealizedNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Open Positions / Trades Today</div>
          <div className="kpi-value mono">
            {dashboard.open_positions} <span style={{ color: "var(--text-muted)", fontSize: 14 }}>/ {dashboard.today_trade_count}</span>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Selected Instrument &amp; Expiry</div>
          <div className="kpi-value mono" style={{ fontSize: 16 }}>
            {dashboard.selected_instrument}
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: 11 }}>{dashboard.selected_expiry}</div>
        </div>
        <div className="card">
          <div className="card-title">Available Funds / Used Margin</div>
          <div className="kpi-value mono" style={{ fontSize: 16 }}>
            ₹{dashboard.available_funds}
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: 11 }}>Used: ₹{dashboard.used_margin}</div>
        </div>
        <div className="card">
          <div className="card-title">Pine Latched Entry Triggers</div>
          <div className="mono" style={{ fontSize: 13 }}>
            <div>BP1 (BUY): <span className="pos-text">{dashboard.bp1 ?? "—"}</span></div>
            <div>SP1 (SELL): <span className="neg-text">{dashboard.sp1 ?? "—"}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Last Spot Price</div>
          <div className="kpi-value mono">{dashboard.last_spot_price ?? "—"}</div>
          <div style={{ color: "var(--text-muted)", fontSize: 11 }}>Market: {dashboard.market_status}</div>
        </div>
        <div className="card">
          <div className="card-title">NIFTY 50 (Live)</div>
          <div className="kpi-value mono">
            {indices?.NIFTY?.ltp
              ? Number(indices.NIFTY.ltp).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : "—"}
          </div>
          <div
            className={`mono ${Number(indices?.NIFTY?.change ?? 0) >= 0 ? "pos-text" : "neg-text"}`}
            style={{ fontSize: 11.5, fontWeight: 700 }}
          >
            {indices?.NIFTY?.change && indices?.NIFTY?.change_pct
              ? `${Number(indices.NIFTY.change) >= 0 ? "+" : ""}${indices.NIFTY.change} (${Number(indices.NIFTY.change_pct) >= 0 ? "+" : ""}${indices.NIFTY.change_pct}%)`
              : "Prev Close: " + (indices?.NIFTY?.prev_close ?? "—")}
          </div>
        </div>
        <div className="card">
          <div className="card-title">BSE SENSEX (Live)</div>
          <div className="kpi-value mono">
            {indices?.SENSEX?.ltp
              ? Number(indices.SENSEX.ltp).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : "—"}
          </div>
          <div
            className={`mono ${Number(indices?.SENSEX?.change ?? 0) >= 0 ? "pos-text" : "neg-text"}`}
            style={{ fontSize: 11.5, fontWeight: 700 }}
          >
            {indices?.SENSEX?.change && indices?.SENSEX?.change_pct
              ? `${Number(indices.SENSEX.change) >= 0 ? "+" : ""}${indices.SENSEX.change} (${Number(indices.SENSEX.change_pct) >= 0 ? "+" : ""}${indices.SENSEX.change_pct}%)`
              : "Prev Close: " + (indices?.SENSEX?.prev_close ?? "—")}
          </div>
        </div>
      </div>

      <EmergencyControls onActionComplete={onRefresh} />

      {dashboard.trading_mode === "PAPER" && (
        <div className="card">
          <div className="card-title">Paper Mode Tick Replay Simulator</div>
          <form onSubmit={sendReplayTick} style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
            <label className="field">
              Tick Price ({dashboard.selected_instrument})
              <input
                className="mono"
                type="number"
                step="0.05"
                value={replayPrice}
                onChange={(e) => setReplayPrice(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn primary">
              <Play size={13} /> Inject Paper Tick
            </button>
          </form>
          {replayLog && (
            <div className="mono" style={{ marginTop: 8, fontSize: 11, color: "var(--text-muted)" }}>{replayLog}</div>
          )}
        </div>
      )}

      {/* Live NIFTY & SENSEX Candlestick Charts Below All Sections */}
      <LiveIndexCharts indices={indices} />
    </>
  );
};
