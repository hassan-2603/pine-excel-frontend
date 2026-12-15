import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { api, LevelRow, LevelSetResponse } from "../services/api";

interface Props {
  levelSets: LevelSetResponse[];
  availableSeries: string[];
  onRefresh: () => void;
}

const LevelTable: React.FC<{ title: string; rows: LevelRow[]; tone: "pos" | "neg" }> = ({ title, rows, tone }) => (
  <div className="card">
    <div className="card-title" style={{ color: tone === "pos" ? "var(--pos)" : "var(--neg)" }}>
      {title} ({rows.length} levels)
    </div>
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Seq</th>
            <th>Series</th>
            <th>Level %</th>
            <th>Calculated Price</th>
            <th>Distance</th>
            <th>State</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const cls = r.is_current_active_level
              ? "row-active-level"
              : r.is_current_stop_loss
              ? "row-sl"
              : r.is_current_target
              ? "row-target"
              : tone === "pos"
              ? "row-positive"
              : "row-negative";
            return (
              <tr key={`${r.polarity}-${r.sequence_no}`} className={cls}>
                <td className="mono">{r.sequence_no}</td>
                <td>{r.series_name}</td>
                <td className="mono">{r.level_percentage}%</td>
                <td className="mono" style={{ fontWeight: 700 }}>{r.calculated_price}</td>
                <td className="mono">{r.current_price_distance ?? "—"}</td>
                <td>
                  {r.is_current_active_level && <span className="badge info">CURRENT</span>}
                  {r.is_current_stop_loss && <span className="badge neg">STOP-LOSS</span>}
                  {r.is_current_target && <span className="badge pos">TARGET</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

const SHEET1_SERIES = [
  {
    value: "BNF_EXPIRY_STANDARD",
    label: "BNF - Expiry (2.3% to 100% · 58 levels)",
    defaultRefType: "INDEX_PREV_CLOSE",
  },
  {
    value: "INDEX_SMALL",
    label: "bnf Expiry -small (0.23% to 5% · 30 levels)",
    defaultRefType: "INDEX_PREV_CLOSE",
  },
  {
    value: "OPTION_PREMIUM_EXTENDED",
    label: "Option - Expiry Premium (23% to 200% · 11 levels)",
    defaultRefType: "OPTION_PREV_CLOSE",
  },
];

export const ExcelLevelMonitor: React.FC<Props> = ({ levelSets, onRefresh }) => {
  const [instrument, setInstrument] = useState("NIFTY");
  const [refPrice, setRefPrice] = useState("24833");
  const [seriesType, setSeriesType] = useState("INDEX_SMALL");
  const [refPriceType, setRefPriceType] = useState("INDEX_PREV_CLOSE");
  const [message, setMessage] = useState<string | null>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const handleSeriesChange = (nextSeries: string) => {
    setSeriesType(nextSeries);
    const meta = SHEET1_SERIES.find((s) => s.value === nextSeries);
    if (meta) {
      setRefPriceType(meta.defaultRefType);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await api.generateLevels({
        instrument,
        reference_price: refPrice,
        series_type: seriesType,
        reference_price_type: refPriceType,
      });
      setMessage(`Generated ${seriesType} levels for ${instrument} @ ${refPrice}`);
      onRefresh();
    } catch (err) {
      setMessage(`Error: ${(err as Error).message}`);
    }
  };

  const sheet1OnlySets = levelSets.filter((ls) =>
    SHEET1_SERIES.some((s) => s.value === ls.series_type)
  );
  const activeSet = sheet1OnlySets[selectedIdx] || sheet1OnlySets[0];

  return (
    <>
      <div className="card">
        <div className="card-title">Dynamic Excel Level Generator (Sheet 1 · Exact Workbook Formulas)</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 10 }}>
          Formulas: <span className="mono">Positive = (ML × %) + ML</span> ·{" "}
          <span className="mono">Negative = ML - (ML × %)</span>
        </div>
        <form onSubmit={handleGenerate} className="form-grid" style={{ alignItems: "end" }}>
          <label className="field">
            Instrument
            <select value={instrument} onChange={(e) => setInstrument(e.target.value)}>
              <option value="NIFTY">NIFTY</option>
              <option value="BANKNIFTY">BANKNIFTY</option>
              <option value="SENSEX">SENSEX</option>
              <option value="MIDCPNIFTY">MIDCPNIFTY</option>
              <option value="CRUDEOIL">CRUDEOIL</option>
              <option value="NATURALGAS">NATURALGAS</option>
            </select>
          </label>
          <label className="field">
            Reference Price (Prev Day Close / ML)
            <input className="mono" type="number" step="0.01" value={refPrice} onChange={(e) => setRefPrice(e.target.value)} required />
          </label>
          <label className="field">
            Reference Price Type
            <select value={refPriceType} onChange={(e) => setRefPriceType(e.target.value)}>
              <option value="INDEX_PREV_CLOSE">INDEX_PREV_CLOSE</option>
              <option value="OPTION_PREV_CLOSE">OPTION_PREV_CLOSE</option>
            </select>
          </label>
          <label className="field">
            Applicable Excel Series (Sheet 1)
            <select value={seriesType} onChange={(e) => handleSeriesChange(e.target.value)}>
              {SHEET1_SERIES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn primary">
            <RefreshCw size={13} /> Calculate &amp; Store Series
          </button>
        </form>
        {message && <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>{message}</div>}
      </div>

      {sheet1OnlySets.length > 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {sheet1OnlySets.map((ls, idx) => (
            <button
              key={`${ls.instrument}-${ls.series_type}`}
              className={`btn ${idx === selectedIdx ? "primary" : ""}`}
              onClick={() => setSelectedIdx(idx)}
            >
              {ls.instrument} · {ls.series_type} (ML={ls.reference_price_positive})
            </button>
          ))}
        </div>
      )}

      {activeSet ? (
        <div className="grid-2">
          <LevelTable
            title={`Positive Series (PL) — ${activeSet.instrument} | ML=${activeSet.reference_price_positive}`}
            rows={activeSet.positive_series}
            tone="pos"
          />
          <LevelTable
            title={`Negative Series (RL) — ${activeSet.instrument} | ML=${activeSet.reference_price_negative}`}
            rows={activeSet.negative_series}
            tone="neg"
          />
        </div>
      ) : (
        <div className="card">No Excel level series generated yet. Enter a reference price above to compute levels.</div>
      )}
    </>
  );
};
