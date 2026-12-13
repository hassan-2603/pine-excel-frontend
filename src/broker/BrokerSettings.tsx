import React, { useState } from "react";
import { Lock, Plug, PlugZap, CheckCircle2 } from "lucide-react";
import { api, BrokerStatus } from "../services/api";

interface Props {
  status: BrokerStatus | null;
  onRefresh: () => void;
}

export const BrokerSettings: React.FC<Props> = ({ status, onRefresh }) => {
  const [clientId, setClientId] = useState(status?.client_id ?? "");
  const [password, setPassword] = useState("");
  const [baseKey, setBaseKey] = useState("");
  const [totpSecret, setTotpSecret] = useState("");
  const [vendorCode, setVendorCode] = useState(status?.vendor_code ?? "");
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await api.saveBrokerCredentials({
        client_id: clientId,
        password,
        base_key: baseKey,
        totp_secret: totpSecret,
        vendor_code: vendorCode,
      });
      setPassword("");
      setBaseKey("");
      setTotpSecret("");
      setFeedback("Credentials encrypted and stored securely on the backend.");
      onRefresh();
    } catch (err) {
      setFeedback(`Error: ${(err as Error).message}`);
    }
  };

  const handleAction = async (fn: () => Promise<unknown>, label: string) => {
    setFeedback(null);
    try {
      const res = await fn();
      setFeedback(`${label}: ${JSON.stringify(res)}`);
      onRefresh();
    } catch (err) {
      setFeedback(`${label} failed: ${(err as Error).message}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="card">
        <div className="card-title">Zebu MYNT Broker Connection Status</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", justifyContent: "space-between" }}>
          <div className="mono" style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <span>Client ID: <strong>{status?.client_id ?? "Not Configured"}</strong></span>
            <span>Vendor Code: <strong>{status?.vendor_code ?? "—"}</strong></span>
            <span>Base Key: <strong>{status?.masked_base_key ?? "—"}</strong></span>
            <span>
              REST Session:{" "}
              <strong className={status?.is_connected ? "pos-text" : "neg-text"}>
                {status?.is_connected ? "CONNECTED" : "DISCONNECTED"}
              </strong>
            </span>
            <span>
              WS Feed:{" "}
              <strong className={status?.ws_connected ? "pos-text" : "warn-text"}>
                {status?.ws_connected ? "STREAMING" : "IDLE"}
              </strong>
            </span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn success" onClick={() => handleAction(api.connectBroker, "Connect")}>
              <PlugZap size={13} /> Connect
            </button>
            <button className="btn" onClick={() => handleAction(api.testBroker, "Test Connection")}>
              <CheckCircle2 size={13} /> Test Connection
            </button>
            <button className="btn danger" onClick={() => handleAction(api.disconnectBroker, "Disconnect")}>
              <Plug size={13} /> Disconnect
            </button>
          </div>
        </div>
        {feedback && <div style={{ marginTop: 10, fontSize: 12, color: "var(--text-muted)" }}>{feedback}</div>}
      </div>

      <div className="card">
        <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Lock size={13} /> Zebu API Credentials (Encrypted at Rest — Never Returned to Browser)
        </div>
        <form onSubmit={handleSave} className="form-grid" style={{ alignItems: "end" }}>
          <label className="field">
            Client ID
            <input value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="e.g. Z58805" required />
          </label>
          <label className="field">
            Vendor Code
            <input value={vendorCode} onChange={(e) => setVendorCode(e.target.value)} placeholder="e.g. Z58805_U" required />
          </label>
          <label className="field">
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </label>
          <label className="field">
            Base Key (API Secret)
            <input type="password" value={baseKey} onChange={(e) => setBaseKey(e.target.value)} required autoComplete="off" />
          </label>
          <label className="field">
            TOTP Secret (Base32) or 6-Digit OTP
            <input type="password" value={totpSecret} onChange={(e) => setTotpSecret(e.target.value)} required autoComplete="off" />
          </label>
          <button type="submit" className="btn primary">Save Encrypted Credentials</button>
        </form>
      </div>
    </div>
  );
};
