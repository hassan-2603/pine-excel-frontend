import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, StrategyConfig } from "../services/api";

interface Props {
  strategy: StrategyConfig | null;
  onRefresh: () => void;
}

export const StrategySettings: React.FC<Props> = ({ strategy, onRefresh }) => {
  const [form, setForm] = useState<StrategyConfig | null>(strategy);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(strategy);
  }, [strategy]);

  if (!form) return <div className="card">Loading strategy configuration...</div>;

  const update = (key: keyof StrategyConfig, val: unknown) => {
    setForm((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await api.updateStrategy(form);
      setMsg("Strategy settings saved and audited.");
      onRefresh();
    } catch (err) {
      setMsg(`Error: ${(err as Error).message}`);
    }
  };

  return (
    <div className="card">
      <div className="card-title">Pine + Excel Strategy &amp; Risk Configuration</div>
      <form onSubmit={handleSubmit} className="form-grid">
        <label className="field">
          Instrument
          <select value={form.instrument} onChange={(e) => update("instrument", e.target.value)}>
            <option value="NIFTY">NIFTY (Lot 65, Step 50)</option>
            <option value="BANKNIFTY">BANKNIFTY (Lot 30, Step 100)</option>
            <option value="SENSEX">SENSEX (Lot 20, Step 100)</option>
            <option value="MIDCPNIFTY">MIDCPNIFTY (Lot 30, Step 50)</option>
            <option value="CRUDEOIL">CRUDEOIL (Lot 100, Step 50)</option>
            <option value="NATURALGAS">NATURALGAS (Lot 1250, Step 5)</option>
          </select>
        </label>
        <label className="field">
          Expiry Day (DD)
          <input value={form.expiry_day} onChange={(e) => update("expiry_day", e.target.value)} maxLength={2} />
        </label>
        <label className="field">
          Expiry Month (MMM)
          <select value={form.expiry_month} onChange={(e) => update("expiry_month", e.target.value)}>
            {["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Trade Direction (Pine TT)
          <select value={form.trade_direction} onChange={(e) => update("trade_direction", e.target.value)}>
            <option value="BUY">BUY (CE)</option>
            <option value="SELL">SELL (PE)</option>
            <option value="BOTH">BOTH</option>
          </select>
        </label>
        <label className="field">
          Lots
          <input type="number" min={1} value={form.lots} onChange={(e) => update("lots", Number(e.target.value))} />
        </label>
        <label className="field">
          Strike Step (0=ATM, +1=OTM, -1=ITM)
          <input type="number" value={form.strike_step} onChange={(e) => update("strike_step", Number(e.target.value))} />
        </label>
        <label className="field">
          Applicable Excel Series
          <select value={form.excel_series_type} onChange={(e) => update("excel_series_type", e.target.value)}>
            <option value="INDEX_SMALL">INDEX_SMALL (Sheet1/2 0.23%-5%)</option>
            <option value="BNF_EXPIRY_STANDARD">BNF_EXPIRY_STANDARD (Sheet1 2.3%-100%)</option>
            <option value="OPTION_PREMIUM_EXTENDED">OPTION_PREMIUM_EXTENDED (23%-200%)</option>
            <option value="OPTION_PREMIUM_CORE">OPTION_PREMIUM_CORE (23%-100%)</option>
            <option value="PINE_OTHER_0_1X">PINE_OTHER_0_1X (LVL * 0.1)</option>
            <option value="PINE_SWING_10X">PINE_SWING_10X (LVL * 10)</option>
          </select>
        </label>
        <label className="field">
          Final Target Exit Rule
          <select value={form.final_target_rule} onChange={(e) => update("final_target_rule", e.target.value)}>
            <option value="EXIT_AT_FINAL_TARGET">Exit Immediately at Final Target</option>
            <option value="HOLD_WITH_TRAILING_SL">Hold with Trailed SL at Prev Level</option>
          </select>
        </label>
        <label className="field">
          Entry Start Time (IST)
          <input value={form.entry_start_time} onChange={(e) => update("entry_start_time", e.target.value)} />
        </label>
        <label className="field">
          Square-Off Time (IST)
          <input value={form.square_off_time} onChange={(e) => update("square_off_time", e.target.value)} />
        </label>
        <label className="field">
          Max Daily Loss (₹)
          <input type="number" value={form.max_daily_loss} onChange={(e) => update("max_daily_loss", e.target.value)} />
        </label>
        <label className="field">
          Max Daily Trades
          <input type="number" min={1} value={form.max_daily_trades} onChange={(e) => update("max_daily_trades", Number(e.target.value))} />
        </label>
        <label className="field">
          Max Open Positions
          <input type="number" min={1} value={form.max_open_positions} onChange={(e) => update("max_open_positions", Number(e.target.value))} />
        </label>
        <label className="field">
          Execution Mode
          <select value={form.trading_mode} onChange={(e) => update("trading_mode", e.target.value)}>
            <option value="PAPER">PAPER TRADING (Safe Default)</option>
            <option value="LIVE">LIVE TRADING (Requires Server Unlock)</option>
          </select>
        </label>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button type="submit" className="btn primary" style={{ width: "100%" }}>
            <Save size={13} /> Save Strategy Settings
          </button>
        </div>
      </form>
      {msg && <div style={{ marginTop: 10, fontSize: 12, color: "var(--text-muted)" }}>{msg}</div>}
    </div>
  );
};
