import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, CheckCircle2, Flag, ShieldAlert, Target } from "lucide-react";
import { api, TradeJourneyResponse } from "../services/api";

interface Props {
  tradeId: string;
  onBack: () => void;
}

export const TradeDetailView: React.FC<Props> = ({ tradeId, onBack }) => {
  const [journey, setJourney] = useState<TradeJourneyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getTradeJourney(tradeId)
      .then((res) => setJourney(res))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [tradeId]);

  if (loading) {
    return (
      <div className="card">
        <button type="button" className="btn" onClick={onBack} style={{ marginBottom: 12 }}>
          <ArrowLeft size={14} /> Back to Trade History
        </button>
        <div style={{ color: "var(--text-muted)" }}>Loading trade journey for {tradeId}...</div>
      </div>
    );
  }

  if (error || !journey) {
    return (
      <div className="card">
        <button type="button" className="btn" onClick={onBack} style={{ marginBottom: 12 }}>
          <ArrowLeft size={14} /> Back to Trade History
        </button>
        <div className="neg-text">{error || "Trade details unavailable."}</div>
      </div>
    );
  }

  const netPnl = Number(journey.net_pnl || 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Top Action & Summary Header */}
      <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn" onClick={onBack}>
            <ArrowLeft size={14} /> Back to Trade History
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong className="mono" style={{ fontSize: 17 }}>{journey.trade_id}</strong>
              <span className={`badge ${journey.direction === "BUY" ? "pos" : "neg"}`}>{journey.direction}</span>
              <span className="badge info">{journey.contract_symbol}</span>
              <span className="badge warn">{journey.trading_mode}</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
              {journey.instrument} · Qty: <strong className="mono">{journey.quantity}</strong> · Series:{" "}
              <strong className="mono">{journey.series_type}</strong> (ML = {journey.reference_price})
            </div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
            Final Net P&amp;L
          </div>
          <div className={`kpi-value mono ${netPnl > 0 ? "pos-text" : netPnl < 0 ? "neg-text" : ""}`}>
            {netPnl > 0 ? "+" : ""}₹{netPnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Initial Trade Setup Plan */}
      <div className="kpi-grid">
        <div className="card">
          <div className="card-title">Entry Price &amp; Level</div>
          <div className="kpi-value mono" style={{ fontSize: 20 }}>{journey.entry_price}</div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
            Level: <strong className="mono">{journey.initial_level_price}</strong> ({journey.initial_level_label})
          </div>
        </div>
        <div className="card card-pnl-neg">
          <div className="card-title">Initial Stop-Loss</div>
          <div className="kpi-value mono neg-text" style={{ fontSize: 20 }}>{journey.initial_stop_loss}</div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Protected floor at entry</div>
        </div>
        <div className="card card-pnl-pos">
          <div className="card-title">Initial Target (#1)</div>
          <div className="kpi-value mono pos-text" style={{ fontSize: 20 }}>{journey.initial_target ?? "—"}</div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>First sequential Excel level</div>
        </div>
        <div className="card">
          <div className="card-title">Final Target Cap</div>
          <div className="kpi-value mono" style={{ fontSize: 20 }}>{journey.final_target}</div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Configured Target Levels Above</div>
        </div>
        <div className="card">
          <div className="card-title">Final Exit</div>
          <div className="kpi-value mono" style={{ fontSize: 20 }}>{journey.exit_price ?? "OPEN"}</div>
          <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Reason: <strong>{journey.exit_reason ?? journey.status}</strong></div>
        </div>
      </div>

      {/* Professional Step-by-Step Connected Flow Diagram */}
      <div className="card">
        <div className="card-title">Sequential Trade Execution Flow &amp; Step-by-Step P&amp;L Diagram</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 0, padding: "10px 4px" }}>
          {journey.steps.map((step, idx) => {
            const stepPnl = Number(step.step_pnl || 0);
            const cumPnl = Number(step.cumulative_pnl || 0);
            const isEntry = step.event_type === "ENTRY";
            const isTarget = step.event_type === "TARGET_ACHIEVED" || step.event_type === "FINAL_TARGET_HIT";
            const isSL = step.event_type === "STOP_LOSS_HIT";

            const borderColor = isTarget
              ? "var(--pos-border)"
              : isSL
              ? "var(--neg-border)"
              : "var(--border-strong)";
            const bgTint = isTarget
              ? "linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)"
              : isSL
              ? "linear-gradient(135deg, #ffffff 0%, #fef2f2 100%)"
              : "linear-gradient(135deg, #ffffff 0%, #f0f8ff 100%)";

            return (
              <React.Fragment key={`${step.step_no}-${step.event_type}`}>
                {/* Connector Arrow with Step Delta between nodes */}
                {idx > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", margin: "2px 0" }}>
                    <div style={{ width: 2, height: 18, background: "var(--border-strong)" }} />
                    <div
                      className={`mono ${stepPnl > 0 ? "pos-text" : stepPnl < 0 ? "neg-text" : ""}`}
                      style={{
                        padding: "3px 12px",
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        background: stepPnl > 0 ? "var(--pos-bg)" : stepPnl < 0 ? "var(--neg-bg)" : "var(--bg-sky-soft)",
                        border: `1.5px solid ${stepPnl > 0 ? "var(--pos-border)" : stepPnl < 0 ? "var(--neg-border)" : "var(--border-strong)"}`,
                      }}
                    >
                      Step Move: {Number(step.step_points) >= 0 ? "+" : ""}{step.step_points} pts ·{" "}
                      {stepPnl >= 0 ? "+" : ""}₹{stepPnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ width: 2, height: 12, background: "var(--border-strong)" }} />
                    <ArrowDown size={16} style={{ color: "var(--text-muted)", marginTop: -4, marginBottom: 2 }} />
                  </div>
                )}

                {/* Step Node Card */}
                <div
                  style={{
                    width: "100%",
                    maxWidth: 820,
                    background: bgTint,
                    border: `1.5px solid ${borderColor}`,
                    borderRadius: 12,
                    padding: "14px 18px",
                    boxShadow: "var(--shadow-soft)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span
                        className="mono"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: "50%",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 800,
                          background: "var(--bg-sky-soft)",
                          border: "1.5px solid var(--border-strong)",
                        }}
                      >
                        {idx + 1}
                      </span>
                      {isEntry && <Flag size={16} />}
                      {isTarget && <CheckCircle2 size={16} className="pos-text" />}
                      {isSL && <ShieldAlert size={16} className="neg-text" />}
                      {!isEntry && !isTarget && !isSL && <Target size={16} />}
                      <strong style={{ fontSize: 15 }}>{step.title}</strong>
                      <span className={`badge ${isTarget ? "pos" : isSL ? "neg" : "info"}`}>
                        {step.event_type}
                      </span>
                    </div>
                    <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(step.timestamp).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
                      gap: 10,
                      borderTop: "1px solid var(--border)",
                      paddingTop: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Execution Price
                      </div>
                      <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>{step.price}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Excel Level
                      </div>
                      <div className="mono" style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {step.level_price} <span style={{ color: "var(--text-muted)", fontSize: 11 }}>({step.level_label})</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Stop-Loss
                      </div>
                      <div className="mono neg-text" style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {step.old_stop_loss && step.old_stop_loss !== step.stop_loss
                          ? `${step.old_stop_loss} → ${step.stop_loss}`
                          : step.stop_loss}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Next Target
                      </div>
                      <div className="mono pos-text" style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {step.target ?? "EXITED / FINAL"}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Step P&amp;L
                      </div>
                      <div className={`mono ${stepPnl > 0 ? "pos-text" : stepPnl < 0 ? "neg-text" : ""}`} style={{ fontSize: 14, fontWeight: 700 }}>
                        {stepPnl > 0 ? "+" : ""}₹{stepPnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                        Cumulative P&amp;L
                      </div>
                      <div className={`mono ${cumPnl > 0 ? "pos-text" : cumPnl < 0 ? "neg-text" : ""}`} style={{ fontSize: 14, fontWeight: 800 }}>
                        {cumPnl > 0 ? "+" : ""}₹{cumPnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
