import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, StrategyConfig } from "../services/api";

interface Props {
  strategy: StrategyConfig | null;
  onRefresh: () => void;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function toIsoDate(day: string, month: string, year2d: string): string {
  const mIdx = MONTHS.indexOf(month.toUpperCase());
  const mm = String(mIdx >= 0 ? mIdx + 1 : 5).padStart(2, "0");
  const dd = String(day || "19").padStart(2, "0");
  const yyyy = `20${String(year2d || "26").padStart(2, "0")}`;
  return `${yyyy}-${mm}-${dd}`;
}

export const StrategySettings: React.FC<Props> = ({ strategy, onRefresh }) => {
  const [form, setForm] = useState<StrategyConfig | null>(strategy);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(strategy);
  }, [strategy]);

  if (!form) return <div className="card">Loading strategy configuration...</div>;

  const update = (key: keyof StrategyConfig, val: unknown) => {
    setForm((prev) => (prev ? { ...prev, [key]: val } : prev));
  };

  const handleExpiryDateChange = (isoDate: string) => {
    const parts = isoDate.split("-");
    if (parts.length !== 3) return;
    const [yyyy, mm, dd] = parts;
    const monthName = MONTHS[Math.max(0, Math.min(11, Number(mm) - 1))] || "MAY";
    setForm((prev) =>
      prev
        ? {
            ...prev,
            expiry_day: dd,
            expiry_month: monthName,
            expiry_year_2d: yyyy.slice(-2),
          }
        : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSaving(true);
    try {
      await api.updateStrategy({
        instrument: form.instrument,
        expiry_day: form.expiry_day,
        expiry_month: form.expiry_month,
        expiry_year_2d: form.expiry_year_2d,
        trade_mode: form.trade_mode,
        target_levels_above: form.target_levels_above,
        sl_levels_below: form.sl_levels_below,
        trade_direction: form.trade_direction,
        lots: form.lots,
        strike_step: form.strike_step,
        excel_series_type: form.excel_series_type,
        final_target_rule: form.final_target_rule,
        entry_start_time: form.entry_start_time,
        entry_end_time: form.entry_end_time,
        square_off_time: form.square_off_time,
        max_daily_loss: form.max_daily_loss,
        daily_target: form.daily_target,
        max_daily_trades: form.max_daily_trades,
        max_open_positions: form.max_open_positions,
        trading_mode: form.trading_mode,
        use_manual_reference_price: form.use_manual_reference_price,
        manual_reference_price:
          form.use_manual_reference_price && form.manual_reference_price
            ? form.manual_reference_price
            : undefined,
      });
      setMsg("Strategy settings saved and audited.");
      onRefresh();
    } catch (err) {
      setMsg(`Error: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-title">Pine + Excel Strategy &amp; Risk Settings</div>
      <form onSubmit={handleSubmit} className="form-grid">
        {/* 1. Selecting Instrument */}
        <label className="field">
          1. Instrument
          <select value={form.instrument} onChange={(e) => update("instrument", e.target.value)}>
            <option value="NIFTY">NIFTY (Lot 65, Step 50)</option>
            <option value="BANKNIFTY">BANKNIFTY (Lot 30, Step 100)</option>
            <option value="SENSEX">SENSEX (Lot 20, Step 100)</option>
            <option value="MIDCPNIFTY">MIDCPNIFTY (Lot 30, Step 50)</option>
            <option value="CRUDEOIL">CRUDEOIL (Lot 100, Step 50)</option>
            <option value="NATURALGAS">NATURALGAS (Lot 1250, Step 5)</option>
          </select>
        </label>

        {/* 2. Expiry Date */}
        <label className="field">
          2. Expiry Date
          <input
            type="date"
            className="mono"
            value={toIsoDate(form.expiry_day, form.expiry_month, form.expiry_year_2d)}
            onChange={(e) => handleExpiryDateChange(e.target.value)}
            required
          />
        </label>

        {/* 3. Trade Type + Direction + Target Levels Above + SL Levels Below */}
        <label className="field">
          3. Trade Type
          <select value={form.trade_mode || "OPTIONS_INTRADAY"} onChange={(e) => update("trade_mode", e.target.value)}>
            <option value="OPTIONS_INTRADAY">Option Intraday (M = 1)</option>
            <option value="OPTION_SWING">Option Swing (M = 10)</option>
            <option value="INDEX">Index / Other (M = 0.1)</option>
          </select>
        </label>

        <label className="field">
          Trade Direction (Pine TT)
          <select value={form.trade_direction} onChange={(e) => update("trade_direction", e.target.value)}>
            <option value="BUY">BUY (Call / CE)</option>
            <option value="SELL">SELL (Put / PE)</option>
            <option value="BOTH">BOTH</option>
          </select>
        </label>

        <label className="field">
          Target Levels Above (1–20)
          <input
            type="number"
            min={1}
            max={20}
            value={form.target_levels_above ?? 2}
            onChange={(e) => update("target_levels_above", Number(e.target.value))}
            required
          />
        </label>

        <label className="field">
          SL Levels Below (1–20)
          <input
            type="number"
            min={1}
            max={20}
            value={form.sl_levels_below ?? 1}
            onChange={(e) => update("sl_levels_below", Number(e.target.value))}
            required
          />
        </label>

        {/* 4. Number of Lots */}
        <label className="field">
          4. Number of Lots
          <input
            type="number"
            min={1}
            value={form.lots}
            onChange={(e) => update("lots", Number(e.target.value))}
            required
          />
        </label>

        {/* 5. Strike Step */}
        <label className="field">
          5. Strike Step (0=ATM, +1=OTM, -1=ITM)
          <input
            type="number"
            value={form.strike_step}
            onChange={(e) => update("strike_step", Number(e.target.value))}
            required
          />
        </label>

        {/* 6. Applicable Excel Series (All 3 series from Sheet 1 of daily levels.xlsx) */}
        <label className="field">
          6. Applicable Excel Series (Sheet 1)
          <select value={form.excel_series_type} onChange={(e) => update("excel_series_type", e.target.value)}>
            <option value="BNF_EXPIRY_STANDARD">BNF - Expiry (2.3% to 100% · 58 levels)</option>
            <option value="INDEX_SMALL">bnf Expiry -small (0.23% to 5% · 30 levels)</option>
            <option value="OPTION_PREMIUM_EXTENDED">Option - Expiry Premium (23% to 200% · 11 levels)</option>
          </select>
        </label>

        {/* 7. Final Target Exit Rule */}
        <label className="field">
          7. Final Target Exit Rule
          <select value={form.final_target_rule} onChange={(e) => update("final_target_rule", e.target.value)}>
            <option value="EXIT_AT_FINAL_TARGET">Exit Immediately at Final Target</option>
            <option value="HOLD_WITH_TRAILING_SL">Hold with Trailed SL at Previous Level</option>
          </select>
        </label>

        {/* 8. Entry Time & Square-Off Time */}
        <label className="field">
          8a. Entry Start Time (IST)
          <input
            type="time"
            value={form.entry_start_time}
            onChange={(e) => update("entry_start_time", e.target.value)}
            required
          />
        </label>

        <label className="field">
          8b. Entry End Time (IST)
          <input
            type="time"
            value={form.entry_end_time}
            onChange={(e) => update("entry_end_time", e.target.value)}
            required
          />
        </label>

        <label className="field">
          8c. Square-Off Time (IST)
          <input
            type="time"
            value={form.square_off_time}
            onChange={(e) => update("square_off_time", e.target.value)}
            required
          />
        </label>

        {/* 9. Max Daily Loss */}
        <label className="field">
          9. Max Daily Loss (₹)
          <input
            type="number"
            min={0}
            value={form.max_daily_loss}
            onChange={(e) => update("max_daily_loss", e.target.value)}
            required
          />
        </label>

        {/* 10. Daily Target */}
        <label className="field">
          10. Daily Target (₹)
          <input
            type="number"
            min={0}
            value={form.daily_target ?? "50000"}
            onChange={(e) => update("daily_target", e.target.value)}
            required
          />
        </label>

        {/* 11. Maximum Daily Trades */}
        <label className="field">
          11. Maximum Daily Trades
          <input
            type="number"
            min={1}
            value={form.max_daily_trades}
            onChange={(e) => update("max_daily_trades", Number(e.target.value))}
            required
          />
        </label>

        {/* 12. Maximum Open Positions */}
        <label className="field">
          12. Maximum Open Positions
          <input
            type="number"
            min={1}
            value={form.max_open_positions}
            onChange={(e) => update("max_open_positions", Number(e.target.value))}
            required
          />
        </label>

        {/* 13. Execution Mode */}
        <label className="field">
          13. Execution Mode
          <select value={form.trading_mode} onChange={(e) => update("trading_mode", e.target.value)}>
            <option value="PAPER">PAPER TRADING (Safe Default)</option>
            <option value="LIVE">LIVE TRADING (Requires Server Unlock)</option>
          </select>
        </label>

        {/* Reference Price Source (Auto Zebu Prev Close vs Manual Override) */}
        <label className="field">
          Reference Price Source (ML)
          <select
            value={form.use_manual_reference_price ? "MANUAL" : "AUTO"}
            onChange={(e) => update("use_manual_reference_price", e.target.value === "MANUAL")}
          >
            <option value="AUTO">AUTO (Zebu Previous Day Close)</option>
            <option value="MANUAL">MANUAL (Trade Using My Reference Price)</option>
          </select>
        </label>

        {form.use_manual_reference_price && (
          <label className="field">
            Manual Reference Price (ML)
            <input
              type="number"
              step="0.05"
              min={0.05}
              className="mono"
              value={form.manual_reference_price ?? ""}
              onChange={(e) => update("manual_reference_price", e.target.value)}
              placeholder="e.g. 26000"
              required
            />
          </label>
        )}

        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <button type="submit" className="btn primary" style={{ width: "100%" }} disabled={saving}>
            <Save size={13} /> {saving ? "Saving..." : "Save Strategy Settings"}
          </button>
        </div>
      </form>
      {msg && <div style={{ marginTop: 10, fontSize: 12, color: "var(--text-muted)" }}>{msg}</div>}
    </div>
  );
};
