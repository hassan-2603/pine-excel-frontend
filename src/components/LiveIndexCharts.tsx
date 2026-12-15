import React, { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart, IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { Maximize2, TrendingDown, TrendingUp, ZoomIn, ZoomOut } from "lucide-react";
import { CandleBar, LiveIndexData, LiveIndicesResponse } from "../services/api";

interface SingleChartProps {
  title: string;
  data: LiveIndexData | undefined;
}

const SingleCandleChart: React.FC<SingleChartProps> = ({ title, data }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const [ohlcHover, setOhlcHover] = useState<CandleBar | null>(null);
  const barSpacingRef = useRef<number>(14);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#ffffff" },
        textColor: "#0b1220",
        fontFamily: "'JetBrains Mono', Consolas, monospace",
        fontSize: 11.5,
      },
      grid: {
        vertLines: { color: "#eaf4fc" },
        horzLines: { color: "#eaf4fc" },
      },
      crosshair: {
        vertLine: { color: "#9ec8e8", labelBackgroundColor: "#eaf5fe" },
        horzLine: { color: "#9ec8e8", labelBackgroundColor: "#eaf5fe" },
      },
      rightPriceScale: {
        borderColor: "#dcecf8",
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: "#dcecf8",
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 6,
        barSpacing: barSpacingRef.current,
        minBarSpacing: 4,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true,
        pinch: true,
      },
      width: containerRef.current.clientWidth,
      height: 320,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#15803d",
      downColor: "#b91c1c",
      borderUpColor: "#15803d",
      borderDownColor: "#b91c1c",
      wickUpColor: "#15803d",
      wickDownColor: "#b91c1c",
    });

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setOhlcHover(null);
        return;
      }
      const val = param.seriesData.get(series) as CandleBar | undefined;
      if (val && typeof val.open === "number") {
        setOhlcHover(val);
      }
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !data?.candles?.length) return;
    const sorted = [...data.candles]
      .sort((a, b) => a.time - b.time)
      .map((c) => ({
        time: c.time as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }));
    seriesRef.current.setData(sorted);
  }, [data?.candles]);

  const zoom = (factor: number) => {
    barSpacingRef.current = Math.max(4, Math.min(48, Math.round(barSpacingRef.current * factor)));
    chartRef.current?.timeScale().applyOptions({ barSpacing: barSpacingRef.current });
  };

  const fitChart = () => {
    barSpacingRef.current = 14;
    chartRef.current?.timeScale().applyOptions({ barSpacing: 14 });
    chartRef.current?.timeScale().fitContent();
  };

  const ltp = data?.ltp ? Number(data.ltp) : null;
  const change = data?.change ? Number(data.change) : null;
  const changePct = data?.change_pct ? Number(data.change_pct) : null;
  const isUp = (change ?? 0) >= 0;
  const lastCandle = data?.candles?.length ? data.candles[data.candles.length - 1] : null;
  const shownOhlc = ohlcHover || lastCandle;

  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 8 }}>
        <div>
          <div className="card-title" style={{ marginBottom: 4 }}>{title} · Live 1m Candlestick</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <span className="kpi-value mono" style={{ fontSize: 22 }}>
              {ltp !== null ? ltp.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}
            </span>
            {change !== null && changePct !== null && (
              <span
                className={`mono ${isUp ? "pos-text" : "neg-text"}`}
                style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 700, fontSize: 12.5 }}
              >
                {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                {isUp ? "+" : ""}
                {change.toFixed(2)} ({isUp ? "+" : ""}
                {changePct.toFixed(2)}%)
              </span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className="btn" style={{ padding: "5px 8px" }} onClick={() => zoom(1.3)} title="Zoom In">
            <ZoomIn size={13} />
          </button>
          <button type="button" className="btn" style={{ padding: "5px 8px" }} onClick={() => zoom(0.75)} title="Zoom Out">
            <ZoomOut size={13} />
          </button>
          <button type="button" className="btn" style={{ padding: "5px 10px", fontSize: 11.5 }} onClick={fitChart} title="Fit Chart">
            <Maximize2 size={12} /> Fit
          </button>
        </div>
      </div>

      {shownOhlc && (
        <div className="mono" style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 11.5, color: "var(--text-muted)" }}>
          <span>O: <strong style={{ color: "var(--text-primary)" }}>{shownOhlc.open.toFixed(2)}</strong></span>
          <span>H: <strong className="pos-text">{shownOhlc.high.toFixed(2)}</strong></span>
          <span>L: <strong className="neg-text">{shownOhlc.low.toFixed(2)}</strong></span>
          <span>C: <strong style={{ color: "var(--text-primary)" }}>{shownOhlc.close.toFixed(2)}</strong></span>
          {data?.prev_close && <span>Prev Close: <strong>{data.prev_close}</strong></span>}
        </div>
      )}

      <div
        ref={containerRef}
        style={{
          width: "100%",
          minHeight: 320,
          border: "1px solid var(--border)",
          borderRadius: 8,
          overflow: "hidden",
          background: "#ffffff",
          cursor: "grab",
        }}
      />
      {!data?.candles?.length && (
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
          Waiting for live ticks from Zebu NorenWSTP to draw 1-minute candles...
        </div>
      )}
    </div>
  );
};

interface LiveIndexChartsProps {
  indices: LiveIndicesResponse | null;
}

export const LiveIndexCharts: React.FC<LiveIndexChartsProps> = ({ indices }) => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
        Live Candlestick Charts (Scroll / Pinch to Zoom · Drag to Slide · Double-Click Axis to Fit)
      </div>
      <div className="grid-2">
        <SingleCandleChart title="NIFTY 50 (NSE)" data={indices?.NIFTY} />
        <SingleCandleChart title="BSE SENSEX (BSE)" data={indices?.SENSEX} />
      </div>
    </div>
  );
};
