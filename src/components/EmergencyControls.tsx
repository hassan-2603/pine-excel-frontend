import React, { useState } from "react";
import { ShieldAlert, Pause, Play, XOctagon, PowerOff, Ban } from "lucide-react";
import { api } from "../services/api";

interface Props {
  onActionComplete: () => void;
}

export const EmergencyControls: React.FC<Props> = ({ onActionComplete }) => {
  const [armedAction, setArmedAction] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const execute = async (actionKey: string, fn: () => Promise<unknown>, label: string) => {
    if (armedAction !== actionKey) {
      setArmedAction(actionKey);
      setStatusMsg(`Click "${label}" again to confirm.`);
      return;
    }
    setArmedAction(null);
    try {
      await fn();
      setStatusMsg(`Executed: ${label}`);
      onActionComplete();
    } catch (err) {
      setStatusMsg(`Error: ${(err as Error).message}`);
    }
  };

  return (
    <div className="card" style={{ borderColor: "rgba(239, 68, 68, 0.35)" }}>
      <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6, color: "#fca5a5" }}>
        <ShieldAlert size={14} /> Emergency Controls (Two-Click Protected)
      </div>
      <div className="emergency-bar">
        <button
          className={`btn ${armedAction === "stop" ? "danger" : "warning"}`}
          onClick={() => execute("stop", api.stopNewEntries, "Stop New Entries")}
        >
          <Ban size={13} /> {armedAction === "stop" ? "CONFIRM: Stop Entries" : "Stop New Entries"}
        </button>
        <button
          className={`btn ${armedAction === "pause" ? "danger" : ""}`}
          onClick={() => execute("pause", api.pauseTrading, "Pause Trading")}
        >
          <Pause size={13} /> {armedAction === "pause" ? "CONFIRM: Pause" : "Pause Trading"}
        </button>
        <button
          className="btn success"
          onClick={() => execute("resume", api.resumeTrading, "Resume Trading")}
        >
          <Play size={13} /> {armedAction === "resume" ? "CONFIRM: Resume" : "Resume Trading"}
        </button>
        <button
          className={`btn ${armedAction === "cancel" ? "danger" : "warning"}`}
          onClick={() => execute("cancel", api.cancelPendingOrders, "Cancel Pending Orders")}
        >
          <XOctagon size={13} /> {armedAction === "cancel" ? "CONFIRM: Cancel Orders" : "Cancel Pending Orders"}
        </button>
        <button
          className="btn danger"
          onClick={() => execute("exitall", api.exitAllPositions, "Exit All Positions")}
        >
          <ShieldAlert size={13} /> {armedAction === "exitall" ? "CONFIRM: EXIT ALL NOW" : "Exit All Positions"}
        </button>
        <button
          className={`btn ${armedAction === "disc" ? "danger" : ""}`}
          onClick={() => execute("disc", api.disconnectBroker, "Disconnect Broker")}
        >
          <PowerOff size={13} /> {armedAction === "disc" ? "CONFIRM: Disconnect" : "Disconnect Broker"}
        </button>
        {armedAction && (
          <button className="btn" onClick={() => { setArmedAction(null); setStatusMsg(null); }}>
            Cancel
          </button>
        )}
      </div>
      {statusMsg && (
        <div style={{ marginTop: 8, fontSize: 12, color: "#fde68a" }}>{statusMsg}</div>
      )}
    </div>
  );
};
