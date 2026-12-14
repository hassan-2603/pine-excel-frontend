import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, Plug, PlugZap, RefreshCw, ShieldCheck, X } from "lucide-react";
import { api, BrokerStatus } from "../services/api";

interface Props {
  status: BrokerStatus | null;
  onRefresh: () => void;
}

export const BrokerSettings: React.FC<Props> = ({ status, onRefresh }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [clientId, setClientId] = useState(status?.client_id ?? "");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [vendorCode, setVendorCode] = useState(status?.vendor_code ?? "");
  const [apiSecret, setApiSecret] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [liveOrders, setLiveOrders] = useState<Array<Record<string, unknown>>>([]);
  const [livePositions, setLivePositions] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    if (!status?.is_connected) {
      setLiveOrders([]);
      setLivePositions([]);
      return;
    }
    api
      .getBrokerLiveState()
      .then((res) => {
        setLiveOrders(res.orders || []);
        setLivePositions(res.positions || []);
      })
      .catch(() => {});
  }, [status?.is_connected]);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setBusy(true);
    try {
      await api.saveBrokerCredentials({
        client_id: clientId.trim(),
        password,
        base_key: apiSecret.trim(),
        totp_secret: totp.trim(),
        vendor_code: vendorCode.trim(),
      });
      setPassword("");
      setApiSecret("");
      setTotp("");
      await api.connectBroker();
      setFeedback("Connected to Zebu MYNT (QuickAuth) & NorenWSTP live WebSocket started.");
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setFeedback(`Error: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAction = async (fn: () => Promise<unknown>, label: string) => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await fn();
      setFeedback(`${label}: ${JSON.stringify(res)}`);
      onRefresh();
    } catch (err) {
      setFeedback(`${label} failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="card">
        <div className="card-title">Zebu MYNT Connection Status (QuickAuth + NorenWSTP)</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <span className={`pill ${status?.is_connected ? "ok" : "err"}`}>
              {status?.is_connected
                ? `Connected (${status.user_id_masked || status.client_id})`
                : "Disconnected"}
            </span>
            <span className={`pill ${status?.ws_connected ? "ok" : "warn"}`}>
              NorenWSTP: {status?.ws_connected ? "STREAMING" : "IDLE"}
            </span>
            <span className="mono" style={{ fontSize: 12 }}>
              Vendor Code: <strong>{status?.vendor_code ?? "—"}</strong>
            </span>
            <span className="mono" style={{ fontSize: 12 }}>
              API Secret: <strong>{status?.masked_base_key ?? "—"}</strong>
            </span>
            {status?.expires_at && (
              <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Expires (06:00 IST): <strong>{new Date(status.expires_at).toLocaleString("en-IN")}</strong>
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn primary" onClick={() => setModalOpen(true)} disabled={busy}>
              <PlugZap size={13} /> Connect Zebu MYNT
            </button>
            <button className="btn" onClick={() => handleAction(api.reconcileBroker, "Reconcile Broker")} disabled={busy}>
              <ShieldCheck size={13} /> Reconcile Broker
            </button>
            <button className="btn" onClick={() => handleAction(api.testBroker, "Test Connection")} disabled={busy}>
              <CheckCircle2 size={13} /> Test
            </button>
            <button className="btn danger" onClick={() => handleAction(api.disconnectBroker, "Disconnect")} disabled={busy}>
              <Plug size={13} /> Disconnect
            </button>
          </div>
        </div>
        {feedback && <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--text-secondary)" }}>{feedback}</div>}
      </div>

      {/* QuickAuth Direct Form */}
      <div className="card">
        <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Lock size={13} /> Zebu MYNT QuickAuth Login (Encrypted at Rest · Never Stored in Browser)
        </div>
        <form onSubmit={handleConnectSubmit} className="form-grid" style={{ alignItems: "end" }}>
          <label className="field">
            1. User ID (Client ID)
            <input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="e.g. Z69661" required />
          </label>
          <label className="field">
            2. Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </label>
          <label className="field">
            3. 2FA / TOTP (6-digit code)
            <input type="password" value={totp} onChange={(e) => setTotp(e.target.value)} placeholder="6-digit TOTP" required autoComplete="off" />
          </label>
          <label className="field">
            4. Vendor Code
            <input value={vendorCode} onChange={(e) => setVendorCode(e.target.value)} placeholder="e.g. Z69661_U" required />
          </label>
          <label className="field">
            5. API Secret
            <input type="password" value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} required autoComplete="off" />
          </label>
          <button type="submit" className="btn primary" disabled={busy}>
            <PlugZap size={13} /> {busy ? "Connecting..." : "Connect Zebu MYNT"}
          </button>
        </form>
      </div>

      {/* Live Broker OrderBook & PositionBook */}
      {status?.is_connected && (
        <div className="grid-2">
          <div className="card">
            <div className="card-title" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Live Zebu PositionBook ({livePositions.length})</span>
              <button className="btn" style={{ padding: "4px 8px", fontSize: 11 }} onClick={onRefresh}>
                <RefreshCw size={12} /> Refresh
              </button>
            </div>
            {livePositions.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: 12 }}>No broker positions today.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Symbol</th>
                      <th>Exch</th>
                      <th>Net Qty</th>
                      <th>Avg Price</th>
                      <th>LTP</th>
                      <th>URMTOM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {livePositions.map((p, idx) => (
                      <tr key={idx}>
                        <td className="mono">{String(p.tsym ?? "")}</td>
                        <td>{String(p.exch ?? "")}</td>
                        <td className="mono">{String(p.netqty ?? "0")}</td>
                        <td className="mono">{String(p.netavgprc ?? "0")}</td>
                        <td className="mono">{String(p.lp ?? "0")}</td>
                        <td className="mono">{String(p.urmtom ?? "0")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Live Zebu OrderBook ({liveOrders.length})</div>
            {liveOrders.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: 12 }}>No broker orders today.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Order No</th>
                      <th>Symbol</th>
                      <th>Side</th>
                      <th>Qty</th>
                      <th>Filled</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {liveOrders.map((o, idx) => (
                      <tr key={idx}>
                        <td className="mono">{String(o.norenordno ?? "")}</td>
                        <td className="mono">{String(o.tsym ?? "")}</td>
                        <td>{String(o.trantype ?? "")}</td>
                        <td className="mono">{String(o.qty ?? "0")}</td>
                        <td className="mono">{String(o.fillshares ?? "0")}</td>
                        <td>{String(o.status ?? "")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Clean QuickAuth Connect Modal */}
      {modalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(11, 18, 32, 0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 480, width: "100%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Connect Zebu MYNT</h3>
              <button className="btn" style={{ padding: 6 }} onClick={() => setModalOpen(false)} aria-label="Close">
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleConnectSubmit} className="form-grid">
              <label className="field">
                User ID
                <input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="e.g. Z69661" required />
              </label>
              <label className="field">
                Password
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
              </label>
              <label className="field">
                2FA / TOTP (6-digit code)
                <input type="password" value={totp} onChange={(e) => setTotp(e.target.value)} placeholder="6-digit TOTP" required autoComplete="off" />
              </label>
              <label className="field">
                Vendor Code
                <input value={vendorCode} onChange={(e) => setVendorCode(e.target.value)} placeholder="e.g. Z69661_U" required />
              </label>
              <label className="field" style={{ gridColumn: "1 / -1" }}>
                API Secret
                <input type="password" value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} required autoComplete="off" />
              </label>
              <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 6 }}>
                <button type="button" className="btn" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn primary" disabled={busy}>
                  <PlugZap size={13} /> {busy ? "Connecting..." : "Connect Zebu MYNT"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
