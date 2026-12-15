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
  LiveIndicesResponse,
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
  const [indices, setIndices] = useState<LiveIndicesResponse | null>(null);
  const [wsAlive, setWsAlive] = useState(false);

  const refreshAll = useCallback(async () => {
    try {
      const [d, l, a, h, b, s, idx] = await Promise.all([
        api.getDashboard(),
        api.getLevels(),
        api.getActiveTrades(),
        api.getTradeHistory(),
        api.getBrokerStatus(),
        api.getStrategy(),
        api.getLiveIndices(),
      ]);
      setDashboard(d);
      setLevelSets(l.level_sets);
      setAvailableSeries(l.available_series_types);
      setActiveTrades(a);
      setHistory(h);
      setBroker(b);
      setStrategy(s);
      setIndices(idx);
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
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let disposed = false;

    const connectWs = () => {
      if (disposed) return;
      ws = new WebSocket(getWsUrl());
      ws.onopen = () => setWsAlive(true);
      ws.onclose = () => {
        setWsAlive(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connectWs, 3000);
        }
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "tick" && msg.data) {
            const d = msg.data;
            const mtmMap: Record<string, { current_market_price: string; unrealized_pnl: string }> =
              d.active_mtm || {};
            let totalUnrealized = 0;
            for (const v of Object.values(mtmMap)) {
              totalUnrealized += Number(v.unrealized_pnl || 0);
            }
            setDashboard((prev) => {
              if (!prev) return prev;
              const realized = Number(prev.realized_pnl || 0);
              return {
                ...prev,
                last_spot_price:
                  d.symbol && prev.selected_instrument && d.symbol.toUpperCase() === prev.selected_instrument.toUpperCase()
                    ? d.ltp ?? prev.last_spot_price
                    : prev.last_spot_price,
                bp1: d.bp1 ?? prev.bp1,
                sp1: d.sp1 ?? prev.sp1,
                open_positions: typeof d.active_trade_count === "number" ? d.active_trade_count : prev.open_positions,
                unrealized_pnl: totalUnrealized.toFixed(2),
                total_daily_pnl: (realized + totalUnrealized).toFixed(2),
                server_time_ist: d.timestamp ?? prev.server_time_ist,
              };
            });
            if (d.symbol === "NIFTY" || d.symbol === "SENSEX") {
              const sym = d.symbol as "NIFTY" | "SENSEX";
              setIndices((prev) => {
                const cur = prev?.[sym] || {
                  symbol: sym,
                  ltp: null,
                  prev_close: null,
                  change: null,
                  change_pct: null,
                  updated_at: null,
                  candles: [],
                };
                const ltpStr = d.ltp ?? cur.ltp;
                const pcStr = d.prev_close ?? cur.prev_close;
                let chg = cur.change;
                let chgPct = cur.change_pct;
                if (ltpStr && pcStr && Number(pcStr) > 0) {
                  const diff = Number(ltpStr) - Number(pcStr);
                  chg = diff.toFixed(2);
                  chgPct = ((diff / Number(pcStr)) * 100).toFixed(2);
                }
                const candles = [...cur.candles];
                if (d.candle) {
                  if (candles.length && candles[candles.length - 1].time === d.candle.time) {
                    candles[candles.length - 1] = d.candle;
                  } else {
                    candles.push(d.candle);
                    if (candles.length > 400) candles.shift();
                  }
                }
                const nextObj: LiveIndicesResponse = {
                  NIFTY: prev?.NIFTY || { symbol: "NIFTY", ltp: null, prev_close: null, change: null, change_pct: null, updated_at: null, candles: [] },
                  SENSEX: prev?.SENSEX || { symbol: "SENSEX", ltp: null, prev_close: null, change: null, change_pct: null, updated_at: null, candles: [] },
                };
                nextObj[sym] = {
                  ...cur,
                  ltp: ltpStr,
                  prev_close: pcStr,
                  change: chg,
                  change_pct: chgPct,
                  updated_at: d.timestamp ?? cur.updated_at,
                  candles,
                };
                return nextObj;
              });
            }
            if (Object.keys(mtmMap).length > 0) {
              setActiveTrades((prev) =>
                prev.map((t) =>
                  mtmMap[t.trade_id]
                    ? {
                        ...t,
                        current_market_price: mtmMap[t.trade_id].current_market_price,
                        unrealized_pnl: mtmMap[t.trade_id].unrealized_pnl,
                      }
                    : t
                )
              );
            }
          } else {
            refreshAll();
          }
        } catch {
          refreshAll();
        }
      };
    };

    connectWs();
    return () => {
      disposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [refreshAll]);

  const navItems: Array<{ key: TabKey; label: string; subtitle: string; icon: React.ReactNode }> = [
    {
      key: "dashboard",
      label: "Main Dashboard",
      subtitle: "Live P&L, market telemetry, trade calendar, and emergency controls",
      icon: <LayoutDashboard size={17} />,
    },
    {
      key: "levels",
      label: "Excel Level Monitor",
      subtitle: "Dynamic positive & negative level ladders calculated directly from daily levels.xlsx",
      icon: <Layers size={17} />,
    },
    {
      key: "active",
      label: `Active Trades (${activeTrades.length})`,
      subtitle: "Live positions managed through sequential Excel target and stop-loss progression",
      icon: <Activity size={17} />,
    },
    {
      key: "history",
      label: "Trade History",
      subtitle: "Complete PostgreSQL ledger of entries, targets achieved, SL moves, and net P&L",
      icon: <History size={17} />,
    },
    {
      key: "broker",
      label: "Zebu Broker Settings",
      subtitle: "Encrypted Zebu MYNT authentication, session health, and live WebSocket feed",
      icon: <PlugZap size={17} />,
    },
    {
      key: "strategy",
      label: "Strategy Settings",
      subtitle: "Configure instrument, expiry, trade mode, Sheet 1 Excel series, and risk limits",
      icon: <Sliders size={17} />,
    },
  ];

  const activeNav = navItems.find((n) => n.key === tab) || navItems[0];

  return (
    <div className="terminal-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>EXCEL · PINE TERMINAL</h1>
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
          <div className="mono" style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
            IST: {dashboard?.server_time_ist ? new Date(dashboard.server_time_ist).toLocaleTimeString("en-IN") : "—"}
          </div>
        </header>

        <main className="content">
          <div className="page-header">
            <h2 className="page-title">{activeNav.label}</h2>
            <p className="page-subtitle">{activeNav.subtitle}</p>
          </div>
          {tab === "dashboard" && <MainDashboard dashboard={dashboard} indices={indices} onRefresh={refreshAll} />}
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
