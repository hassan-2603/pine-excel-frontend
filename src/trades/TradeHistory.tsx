import React from "react";
import { TradeHistoryRow } from "../services/api";

interface Props {
  history: TradeHistoryRow[];
}

export const TradeHistory: React.FC<Props> = ({ history }) => {
  return (
    <div className="card">
      <div className="card-title">Persistent Trade History &amp; Level Transition Audit ({history.length})</div>
      {!history.length ? (
        <div style={{ color: "#8b9bb4" }}>No trades recorded yet.</div>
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
                <th>Exit Reason</th>
                <th>Gross P&amp;L</th>
                <th>Charges</th>
                <th>Net P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => {
                const net = Number(h.net_pnl || 0);
                return (
                  <tr key={h.trade_id}>
                    <td className="mono">{h.trade_id}</td>
                    <td className="mono">{new Date(h.entry_time).toLocaleString("en-IN")}</td>
                    <td className="mono">{h.exit_time ? new Date(h.exit_time).toLocaleString("en-IN") : "OPEN"}</td>
                    <td className="mono">{h.contract_symbol}</td>
                    <td>
                      <span className={`badge ${h.direction === "BUY" ? "pos" : "neg"}`}>{h.direction}</span>
                    </td>
                    <td className="mono">{h.quantity}</td>
                    <td className="mono">{h.entry_price}</td>
                    <td className="mono">{h.exit_price ?? "—"}</td>
                    <td className="mono">
                      {h.targets_achieved.length
                        ? h.targets_achieved.map((t) => t.price).join(" → ")
                        : "0"}
                    </td>
                    <td className="mono">{h.sl_transitions.length}</td>
                    <td>{h.exit_reason ?? h.status}</td>
                    <td className="mono">₹{h.gross_pnl}</td>
                    <td className="mono">₹{h.charges}</td>
                    <td className={`mono ${net >= 0 ? "pos-text" : "neg-text"}`} style={{ fontWeight: 700 }}>
                      ₹{h.net_pnl}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
