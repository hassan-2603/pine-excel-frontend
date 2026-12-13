import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  History,
  Layers,
  LayoutDashboard,
  PlugZap,
  Sliders,
} from "lucide-react";
import {
  ActiveTrade,
  api,
  BrokerStatus,
  DashboardData,
  getWsUrl,
  LevelSetResponse,
  StrategyConfig,
  TradeHistoryRow,
} from "./services/api";
import { MainDashboard } from "./dashboard/MainDashboard";
import { ExcelLevelMonitor } from "./levels/ExcelLevelMonitor";
import { ActiveTradeManager } from "./trades/ActiveTradeManager";
import { TradeHistory } from "./trades/TradeHistory";
import { BrokerSettings } from "./broker/BrokerSettings";
import { StrategySettings } from "./settings/StrategySettings";

type TabKey = "dashboard" | "levels" | "active" | "history" | "broker" | "strategy";

export const App: React.FC = () => {
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [levelSets, setLevelSets] = useState<LevelSetResponse[]>([]);
  const [availableSeries, setAvailableSeries] = useState<string[]>([]);
  const [activeTrades, setActiveTrades] = useState<ActiveTrade[]>([]);
  const [history, setHistory] = useState<TradeHistoryRow[]>([]);
  const [broker, setBroker] = useState<BrokerStatus | null>(null);
  const [strategy, setStrategy] = useState<StrategyConfig | null>(null);
  const [wsAlive, setWsAlive] = useState(false);

  const refreshAll = useCallback(async () => {
    try {
      const [d, l, a, h, b, s] = await Promise.all([
        api.getDashboard(),
        api.getLevels(),
        api.getActiveTrades(),
        api.getTradeHistory(),
        api.getBrokerStatus(),
        api.getStrategy(),
      ]);
      setDashboard(d);
      setLevelSets(l.level_sets);
      setAvailableSeries(l.available_series_types);
      setActiveTrades(a);
      setHistory(h);
      setBroker(b);
      setStrategy(s);
    } catch {
      // backend may be starting
    }
  }, []);

  useEffect(() => {
    refreshAll();
    const timer = setInterval(refreshAll, 5000);
    return () => clearInterval(timer);
  }, [refreshAll]);

  useEffect(() => {
    const ws = new WebSocket(getWsUrl());
    ws.onopen = () => setWsAlive(true);
    ws.onclose = () => setWsAlive(false);
    ws.onmessage = () => {
      refreshAll();
    };
    return () => ws.close();
  }, [refreshAll]);

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: "dashboard", label: "Main Dashboard", icon: <LayoutDashboard size={15} /> },
    { key: "levels", label: "Excel Level Monitor", icon: <Layers size={15} /> },
    { key: "active", label: `Active Trades (${activeTrades.length})`, icon: <Activity size={15} /> },
    { key: "history", label: "Trade History", icon: <History size={15} /> },
    { key: "broker", label: "Zebu Broker Settings", icon: <PlugZap size={15} /> },
    { key: "strategy", label: "Strategy Settings", icon: <Sliders size={15} /> },
  ];

  return (
    <div className="terminal-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>EXCEL·PINE TERMINAL</h1>
          <span>Zebu Options Execution Engine</span>
        </div>
        {navItems.map((item) => (
          <button
            key={item.key}
            className={`nav-btn ${tab === item.key ? "active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="status-pills">
            <span className={`pill ${dashboard?.broker_connected ? "ok" : "err"}`}>
              ZEBU: {dashboard?.broker_connected ? "CONNECTED" : "DISCONNECTED"}
            </span>
            <span className={`pill ${dashboard?.trading_engine_status === "RUNNING" ? "ok" : "warn"}`}>
              ENGINE: {dashboard?.trading_engine_status ?? "CONNECTING"}
            </span>
            <span className={`pill ${dashboard?.trading_mode === "LIVE" ? "err" : "warn"}`}>
              MODE: {dashboard?.trading_mode ?? "PAPER"}
            </span>
            <span className={`pill ${wsAlive ? "ok" : "warn"}`}>
              LIVE WS: {wsAlive ? "ONLINE" : "RECONNECTING"}
            </span>
          </div>
          <div className="mono" style={{ fontSize: 11, color: "#8b9bb4" }}>
            IST: {dashboard?.server_time_ist ? new Date(dashboard.server_time_ist).toLocaleTimeString("en-IN") : "—"}
          </div>
        </header>

        <main className="content">
          {tab === "dashboard" && <MainDashboard dashboard={dashboard} onRefresh={refreshAll} />}
          {tab === "levels" && (
            <ExcelLevelMonitor levelSets={levelSets} availableSeries={availableSeries} onRefresh={refreshAll} />
          )}
          {tab === "active" && <ActiveTradeManager trades={activeTrades} />}
          {tab === "history" && <TradeHistory history={history} />}
          {tab === "broker" && <BrokerSettings status={broker} onRefresh={refreshAll} />}
          {tab === "strategy" && <StrategySettings strategy={strategy} onRefresh={refreshAll} />}
        </main>
      </div>
    </div>
  );
};
