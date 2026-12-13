import React, { useState } from "react";
import { Play } from "lucide-react";
import { api, DashboardData } from "../services/api";
import { EmergencyControls } from "../components/EmergencyControls";

interface Props {
  dashboard: DashboardData | null;
  onRefresh: () => void;
}

export const MainDashboard: React.FC<Props> = ({ dashboard, onRefresh }) => {
  const [replayPrice, setReplayPrice] = useState("24900");
  const [replayLog, setReplayLog] = useState<string>("");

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

  return (
    <>
      {dashboard.suspended_reason && (
        <div className="alert-banner">
          <span><strong>ENGINE SUSPENDED:</strong> {dashboard.suspended_reason}</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="card">
          <div className="card-title">Total Daily P&amp;L</div>
          <div className={`kpi-value mono ${pnlNum >= 0 ? "pos-text" : "neg-text"}`}>
            ₹{pnlNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Realized P&amp;L</div>
          <div className={`kpi-value mono ${realizedNum >= 0 ? "pos-text" : "neg-text"}`}>
            ₹{realizedNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Unrealized P&amp;L</div>
          <div className={`kpi-value mono ${unrealizedNum >= 0 ? "pos-text" : "neg-text"}`}>
            ₹{unrealizedNum.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Open Positions / Trades Today</div>
          <div className="kpi-value mono">
            {dashboard.open_positions} <span style={{ color: "#8b9bb4", fontSize: 14 }}>/ {dashboard.today_trade_count}</span>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Selected Instrument &amp; Expiry</div>
          <div className="kpi-value mono" style={{ fontSize: 16 }}>
            {dashboard.selected_instrument}
          </div>
          <div style={{ color: "#8b9bb4", fontSize: 11 }}>{dashboard.selected_expiry}</div>
        </div>
        <div className="card">
          <div className="card-title">Available Funds / Used Margin</div>
          <div className="kpi-value mono" style={{ fontSize: 16 }}>
            ₹{dashboard.available_funds}
          </div>
          <div style={{ color: "#8b9bb4", fontSize: 11 }}>Used: ₹{dashboard.used_margin}</div>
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
          <div style={{ color: "#8b9bb4", fontSize: 11 }}>Market: {dashboard.market_status}</div>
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
            <div className="mono" style={{ marginTop: 8, fontSize: 11, color: "#93c5fd" }}>{replayLog}</div>
          )}
        </div>
      )}
    </>
  );
};
