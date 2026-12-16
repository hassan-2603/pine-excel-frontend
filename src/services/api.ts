export const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export function getWsUrl(): string {
  if (API_BASE) {
    const wsBase = API_BASE.replace(/^http/, "ws");
    return `${wsBase}/ws/live`;
  }
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}/ws/live`;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export interface DashboardData {
  broker_connected: boolean;
  ws_connected: boolean;
  trading_engine_status: string;
  trading_mode: string;
  live_trading_globally_enabled: boolean;
  new_entries_stopped: boolean;
  trading_paused: boolean;
  suspended_reason: string | null;
  market_status: string;
  selected_instrument: string;
  selected_expiry: string;
  last_spot_price: string | null;
  bp1: string | null;
  sp1: string | null;
  available_funds: string;
  used_margin: string;
  open_positions: number;
  realized_pnl: string;
  unrealized_pnl: string;
  total_daily_pnl: string;
  today_trade_count: number;
  server_time_ist: string;
}

export interface LevelRow {
  series_name: string;
  polarity: string;
  label: string;
  level_percentage: string;
  raw_multiplier: string;
  calculated_price: string;
  sequence_no: number;
  current_price_distance: string | null;
  is_current_active_level: boolean;
  is_current_stop_loss: boolean;
  is_current_target: boolean;
}

export interface LevelSetResponse {
  instrument: string;
  series_type: string;
  reference_price_type: string;
  trading_date: string;
  reference_price_positive: string;
  reference_price_negative: string;
  positive_series: LevelRow[];
  negative_series: LevelRow[];
  unified_ladder: LevelRow[];
}

export interface ActiveTrade {
  trade_id: string;
  instrument: string;
  contract_symbol: string;
  direction: string;
  trading_mode: string;
  entry_price: string;
  current_market_price: string;
  current_level: string;
  current_level_label: string;
  previous_level: string;
  active_stop_loss: string;
  next_target: string | null;
  final_target: string;
  quantity: number;
  filled_quantity: number;
  unrealized_pnl: string;
  status: string;
  transition_count: number;
  ladder_preview: Array<{
    index: number;
    label: string;
    price: string;
    is_current: boolean;
    is_sl: boolean;
    is_target: boolean;
    is_achieved: boolean;
  }>;
}

export interface TradeHistoryRow {
  trade_id: string;
  entry_time: string;
  entry_price: string;
  exit_time: string | null;
  exit_price: string | null;
  direction: string;
  instrument: string;
  contract_symbol: string;
  quantity: number;
  trading_mode: string;
  status: string;
  exit_reason: string | null;
  gross_pnl: string;
  charges: string;
  net_pnl: string;
  targets_achieved: Array<{ level_index: number; price: string; at: string }>;
  sl_transitions: Array<{ from: string; to: string; reason: string; at: string }>;
  transitions_count: number;
}

export interface BrokerStatus {
  broker_name: string;
  client_id: string | null;
  user_id_masked: string | null;
  vendor_code: string | null;
  masked_base_key: string | null;
  is_connected: boolean;
  ws_connected: boolean;
  last_login_at: string | null;
  expires_at: string | null;
}

export interface StrategyConfig {
  id: number;
  name: string;
  instrument: string;
  expiry_day: string;
  expiry_month: string;
  expiry_year_2d: string;
  trade_mode: string;
  target_levels_above: number;
  sl_levels_below: number;
  trade_direction: string;
  lots: number;
  strike_step: number;
  chart_mode: string;
  excel_series_type: string;
  option_series_type: string;
  level_tracking_mode: string;
  final_target_rule: string;
  entry_start_time: string;
  entry_end_time: string;
  square_off_time: string;
  max_daily_loss: string;
  daily_target: string;
  max_daily_trades: number;
  max_open_positions: number;
  max_position_qty: number;
  trading_mode: string;
  strict_pine_ml_zone: boolean;
  use_manual_reference_price: boolean;
  manual_reference_price: string | null;
}

export interface CandleBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface LiveIndexData {
  symbol: string;
  ltp: string | null;
  prev_close: string | null;
  change: string | null;
  change_pct: string | null;
  updated_at: string | null;
  candles: CandleBar[];
}

export interface LiveIndicesResponse {
  NIFTY: LiveIndexData;
  SENSEX: LiveIndexData;
}

export interface TradeJourneyStep {
  step_no: number;
  event_type: string;
  title: string;
  timestamp: string;
  price: string;
  level_price: string;
  level_label: string;
  old_stop_loss: string | null;
  stop_loss: string;
  old_target: string | null;
  target: string | null;
  step_points: string;
  step_pnl: string;
  cumulative_points: string;
  cumulative_pnl: string;
}

export interface TradeJourneyResponse {
  trade_id: string;
  instrument: string;
  contract_symbol: string;
  direction: string;
  trading_mode: string;
  series_type: string;
  reference_price: string;
  quantity: number;
  entry_time: string;
  entry_price: string;
  exit_time: string | null;
  exit_price: string | null;
  status: string;
  exit_reason: string | null;
  initial_level_label: string;
  initial_level_price: string;
  initial_stop_loss: string;
  initial_target: string | null;
  final_target: string;
  gross_pnl: string;
  charges: string;
  net_pnl: string;
  steps: TradeJourneyStep[];
}

export const api = {
  getDashboard: () => request<DashboardData>("/api/dashboard"),
  getLiveIndices: () => request<LiveIndicesResponse>("/api/market/live-indices"),
  getLevels: () =>
    request<{ available_series_types: string[]; level_sets: LevelSetResponse[] }>("/api/levels"),
  generateLevels: (body: {
    instrument: string;
    reference_price: string;
    negative_reference_price?: string;
    series_type: string;
    reference_price_type: string;
  }) => request<LevelSetResponse>("/api/levels/generate", { method: "POST", body: JSON.stringify(body) }),
  getActiveTrades: () => request<ActiveTrade[]>("/api/trades/active"),
  getTradeHistory: () => request<TradeHistoryRow[]>("/api/trades/history"),
  getTradeJourney: (tradeId: string) =>
    request<TradeJourneyResponse>(`/api/trades/${encodeURIComponent(tradeId)}/journey`),
  getBrokerStatus: () => request<BrokerStatus>("/api/broker/status"),
  saveBrokerCredentials: (body: {
    client_id: string;
    password: string;
    base_key: string;
    totp_secret: string;
    vendor_code: string;
    imei?: string;
    broker_name?: string;
  }) => request("/api/broker/credentials", { method: "POST", body: JSON.stringify(body) }),
  connectBroker: () => request("/api/broker/connect", { method: "POST" }),
  disconnectBroker: () => request("/api/broker/disconnect", { method: "POST" }),
  testBroker: () => request<{ connected: boolean; message: string }>("/api/broker/test", { method: "POST" }),
  reconcileBroker: () =>
    request<{ ok: boolean; recovered_open_trades: number; broker_positions_checked: number; mismatches: string[] }>(
      "/api/broker/reconcile",
      { method: "POST" }
    ),
  getBrokerLiveState: () =>
    request<{
      connected: boolean;
      orders: Array<Record<string, unknown>>;
      positions: Array<Record<string, unknown>>;
      error?: string;
    }>("/api/broker/live-state"),
  getStrategy: () => request<StrategyConfig>("/api/strategy"),
  updateStrategy: (body: Partial<StrategyConfig>) =>
    request<StrategyConfig>("/api/strategy", { method: "PUT", body: JSON.stringify(body) }),
  stopNewEntries: () => request("/api/emergency/stop-new-entries", { method: "POST" }),
  pauseTrading: () => request("/api/emergency/pause", { method: "POST" }),
  resumeTrading: () => request("/api/emergency/resume", { method: "POST" }),
  cancelPendingOrders: () => request("/api/emergency/cancel-pending-orders", { method: "POST" }),
  exitAllPositions: () => request("/api/emergency/exit-all", { method: "POST" }),
  replayTicks: (ticks: Array<{ symbol: string; price: string; timestamp?: string }>) =>
    request<{ processed_ticks: number; actions: Array<Record<string, unknown>> }>("/api/replay/ticks", {
      method: "POST",
      body: JSON.stringify({ ticks }),
    }),
  getCalendarSummary: () =>
    request<Array<{ date: string; realized_pnl: string; charges: string; net_pnl: string; trade_count: number }>>(
      "/api/trades/calendar-summary"
    ),
  getTradesByDate: (dateStr: string) =>
    request<{
      date: string;
      trade_count: number;
      realized_pnl: string;
      unrealized_pnl: string;
      charges: string;
      net_pnl: string;
      trades: Array<{
        trade_id: string;
        entry_time: string;
        exit_time: string | null;
        instrument: string;
        contract_symbol: string;
        direction: string;
        quantity: number;
        entry_price: string;
        exit_price: string | null;
        status: string;
        exit_reason: string | null;
        realized_pnl: string;
        unrealized_pnl: string;
        charges: string;
        net_pnl: string;
        targets_hit: string[];
        sl_moves: number;
      }>;
    }>(`/api/trades/by-date?date=${encodeURIComponent(dateStr)}`),
};
