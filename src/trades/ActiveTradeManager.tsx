import React from "react";
import { ActiveTrade } from "../services/api";

interface Props {
  trades: ActiveTrade[];
}

export const ActiveTradeManager: React.FC<Props> = ({ trades }) => {
  if (!trades.length) {
    return (
      <div className="card">
        <div className="card-title">Active Trade Management</div>
        <div style={{ color: "#8b9bb4" }}>No open positions. Waiting for a verified Pine entry signal.</div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {trades.map((t) => {
        const upnl = Number(t.unrealized_pnl || 0);
        return (
          <div className="card" key={t.trade_id}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
              <div>
                <span className={`badge ${t.direction === "BUY" ? "pos" : "neg"}`} style={{ marginRight: 8 }}>
                  {t.direction}
                </span>
                <strong className="mono" style={{ fontSize: 15 }}>{t.contract_symbol}</strong>
                <span style={{ color: "#8b9bb4", marginLeft: 10 }}>({t.instrument} · {t.trading_mode})</span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span className="badge info">{t.status}</span>
                <span className="badge warn">Transitions: {t.transition_count}</span>
                <span className={`mono ${upnl >= 0 ? "pos-text" : "neg-text"}`} style={{ fontWeight: 700, fontSize: 15 }}>
                  ₹{upnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="table-wrap" style={{ marginBottom: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Entry</th>
                    <th>LTP</th>
                    <th>Current Level</th>
                    <th>Prev Level / Active SL</th>
                    <th>Next Target</th>
                    <th>Final Target</th>
                    <th>Qty (Filled)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">{t.entry_price}</td>
                    <td className="mono" style={{ fontWeight: 700 }}>{t.current_market_price}</td>
                    <td className="mono" style={{ color: "var(--text-primary)", fontWeight: 700 }}>{t.current_level} ({t.current_level_label})</td>
                    <td className="mono neg-text" style={{ fontWeight: 700 }}>{t.active_stop_loss}</td>
                    <td className="mono pos-text" style={{ fontWeight: 700 }}>{t.next_target ?? "FINAL"}</td>
                    <td className="mono">{t.final_target}</td>
                    <td className="mono">{t.quantity} ({t.filled_quantity})</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="card-title">Sequential Level Progression</div>
            <div className="ladder-track">
              {t.ladder_preview.map((node) => {
                const cls = node.is_current
                  ? "current"
                  : node.is_sl
                  ? "sl"
                  : node.is_target
                  ? "target"
                  : node.is_achieved
                  ? "achieved"
                  : "";
                return (
                  <div key={node.index} className={`ladder-node ${cls}`}>
                    <div style={{ fontSize: 10, color: "#8b9bb4" }}>{node.label}</div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 13 }}>{node.price}</div>
                    <div>
                      {node.is_current && <span className="badge info">CURRENT</span>}
                      {node.is_sl && <span className="badge neg">ACTIVE SL</span>}
                      {node.is_target && <span className="badge warn">NEXT TGT</span>}
                      {!node.is_current && !node.is_sl && !node.is_target && node.is_achieved && (
                        <span className="badge pos">ACHIEVED</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
