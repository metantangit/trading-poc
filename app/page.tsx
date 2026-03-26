"use client";

import { useState, useEffect, useCallback } from "react";

type StockData = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type Signal = {
  date: string;
  type: "BUY" | "SELL";
  price: number;
  reason: string;
};

type Trade = {
  type: string;
  date: string;
  price: number;
  profit?: number;
};

type ApiResponse = {
  symbol: string;
  data: StockData[];
  shortMA: { date: string; value: number | null }[];
  longMA: { date: string; value: number | null }[];
  signals: Signal[];
  currentSignal: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  backtest: {
    initialCapital: number;
    finalValue: number;
    totalReturn: number;
    trades: Trade[];
    totalTrades: number;
    winRate: number;
    holdingShares: number;
  };
  meta: { name: string; currency: string; exchange: string };
};

const SYMBOLS = ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN", "GOOGL", "META", "SPY"];

export default function Home() {
  const [symbol, setSymbol] = useState("NVDA");
  const [stockData, setStockData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async (sym: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/stocks?symbol=${sym}`);
      const data = await res.json();
      if (!data.error) setStockData(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData(symbol);
  }, [symbol, fetchData]);

  return (
    <div className="min-h-screen p-6 max-w-7xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="text-[var(--accent-blue)]">Auto</span>Trader
          </h1>
          <p className="text-[var(--text-secondary)] text-sm mt-1">
            AI 기반 미국주식 자동매매 시스템
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="pulse-dot" />
          <span className="text-sm text-[var(--text-secondary)]">실시간 데이터</span>
        </div>
      </header>

      {/* Symbol Selector */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {SYMBOLS.map((sym) => (
          <button
            key={sym}
            onClick={() => setSymbol(sym)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              symbol === sym
                ? "bg-[var(--accent-blue)] text-white"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-white border border-[var(--border)]"
            }`}
          >
            {sym}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-96">
          <div className="text-[var(--text-secondary)]">데이터 로딩 중...</div>
        </div>
      ) : stockData ? (
        <>
          {/* Price Header */}
          <div className="glass-card p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold">{stockData.meta.name}</h2>
                  <span className="text-[var(--text-secondary)] text-sm">
                    {stockData.symbol} · {stockData.meta.exchange}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-4xl font-bold">
                    ${stockData.currentPrice.toLocaleString()}
                  </span>
                  <span
                    className={`text-lg font-semibold ${
                      stockData.change >= 0
                        ? "text-[var(--accent-green)]"
                        : "text-[var(--accent-red)]"
                    }`}
                  >
                    {stockData.change >= 0 ? "+" : ""}
                    {stockData.change} ({stockData.changePercent}%)
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-[var(--text-secondary)] mb-1">
                  현재 시그널
                </div>
                <span
                  className={
                    stockData.currentSignal === "BUY"
                      ? "signal-buy text-lg"
                      : stockData.currentSignal === "SELL"
                        ? "signal-sell text-lg"
                        : "signal-hold text-lg"
                  }
                >
                  {stockData.currentSignal === "BUY"
                    ? "매수"
                    : stockData.currentSignal === "SELL"
                      ? "매도"
                      : "관망"}
                </span>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="glass-card p-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">
              가격 차트 (6개월)
              <span className="text-sm text-[var(--text-secondary)] ml-2">
                5일선 / 20일선
              </span>
            </h3>
            <MiniChart data={stockData} />
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="stat-card">
              <div className="text-sm text-[var(--text-secondary)]">초기 자본</div>
              <div className="text-xl font-bold mt-1">
                ${stockData.backtest.initialCapital.toLocaleString()}
              </div>
            </div>
            <div className="stat-card glow-green">
              <div className="text-sm text-[var(--text-secondary)]">현재 가치</div>
              <div className="text-xl font-bold mt-1 text-[var(--accent-green)]">
                ${stockData.backtest.finalValue.toLocaleString()}
              </div>
            </div>
            <div className="stat-card">
              <div className="text-sm text-[var(--text-secondary)]">수익률</div>
              <div
                className={`text-xl font-bold mt-1 ${
                  stockData.backtest.totalReturn >= 0
                    ? "text-[var(--accent-green)]"
                    : "text-[var(--accent-red)]"
                }`}
              >
                {stockData.backtest.totalReturn >= 0 ? "+" : ""}
                {stockData.backtest.totalReturn}%
              </div>
            </div>
            <div className="stat-card">
              <div className="text-sm text-[var(--text-secondary)]">승률</div>
              <div className="text-xl font-bold mt-1">
                {stockData.backtest.winRate}%
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                {stockData.backtest.totalTrades}건 거래
              </div>
            </div>
          </div>

          {/* Signals & Trades */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Recent Signals */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4">매매 시그널</h3>
              <div className="space-y-1">
                {stockData.signals.length === 0 ? (
                  <p className="text-[var(--text-secondary)] text-sm">
                    시그널 없음
                  </p>
                ) : (
                  [...stockData.signals].reverse().slice(0, 8).map((sig, i) => (
                    <div key={i} className="trade-row flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            sig.type === "BUY" ? "signal-buy" : "signal-sell"
                          }
                        >
                          {sig.type === "BUY" ? "매수" : "매도"}
                        </span>
                        <span className="text-sm">${sig.price}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[var(--text-secondary)]">
                          {sig.date}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)]">
                          {sig.reason}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Trade History */}
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold mb-4">거래 내역 (백테스트)</h3>
              <div className="space-y-1">
                {stockData.backtest.trades.length === 0 ? (
                  <p className="text-[var(--text-secondary)] text-sm">
                    거래 없음
                  </p>
                ) : (
                  [...stockData.backtest.trades].reverse().map((trade, i) => (
                    <div key={i} className="trade-row flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className={
                            trade.type === "BUY" ? "signal-buy" : "signal-sell"
                          }
                        >
                          {trade.type === "BUY" ? "매수" : "매도"}
                        </span>
                        <span className="text-sm">${trade.price}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-[var(--text-secondary)]">
                          {trade.date}
                        </div>
                        {trade.profit !== undefined && (
                          <div
                            className={`text-sm font-semibold ${
                              trade.profit >= 0
                                ? "text-[var(--accent-green)]"
                                : "text-[var(--accent-red)]"
                            }`}
                          >
                            {trade.profit >= 0 ? "+" : ""}${trade.profit.toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Strategy Info */}
          <div className="glass-card p-6 mt-6">
            <h3 className="text-lg font-semibold mb-3">전략 설명</h3>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-[var(--accent-blue)] font-semibold mb-1">
                  이동평균 크로스 전략
                </div>
                <p className="text-[var(--text-secondary)]">
                  5일 단기 이동평균선과 20일 장기 이동평균선의 교차를 통해
                  매매 시점을 포착합니다.
                </p>
              </div>
              <div>
                <div className="text-[var(--accent-green)] font-semibold mb-1">
                  골든크로스 → 매수
                </div>
                <p className="text-[var(--text-secondary)]">
                  단기선이 장기선을 아래에서 위로 돌파하면 상승 추세 전환으로
                  판단하여 매수합니다.
                </p>
              </div>
              <div>
                <div className="text-[var(--accent-red)] font-semibold mb-1">
                  데드크로스 → 매도
                </div>
                <p className="text-[var(--text-secondary)]">
                  단기선이 장기선을 위에서 아래로 돌파하면 하락 추세 전환으로
                  판단하여 매도합니다.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className="text-center text-xs text-[var(--text-secondary)] mt-8 pb-8">
            Yahoo Finance 실시간 데이터 · 이동평균 크로스 전략 · 한국투자증권 API 연동 예정
          </footer>
        </>
      ) : null}
    </div>
  );
}

// SVG 기반 미니 차트
function MiniChart({ data }: { data: ApiResponse }) {
  const quotes = data.data.slice(-60);
  const ma5 = data.shortMA.slice(-60);
  const ma20 = data.longMA.slice(-60);

  const allPrices = quotes.map((d) => d.close);
  const min = Math.min(...allPrices) * 0.995;
  const max = Math.max(...allPrices) * 1.005;

  const W = 900;
  const H = 300;
  const pad = { top: 10, right: 10, bottom: 30, left: 60 };
  const cw = W - pad.left - pad.right;
  const ch = H - pad.top - pad.bottom;

  const x = (i: number) => pad.left + (i / (quotes.length - 1)) * cw;
  const y = (v: number) => pad.top + ch - ((v - min) / (max - min)) * ch;

  const pricePath = quotes
    .map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.close)}`)
    .join(" ");

  const ma5Path = ma5
    .filter((d) => d.value != null)
    .map((d, i, arr) => `${i === 0 ? "M" : "L"}${x(quotes.length - arr.length + i)},${y(d.value!)}`)
    .join(" ");

  const ma20Path = ma20
    .filter((d) => d.value != null)
    .map((d, i, arr) => `${i === 0 ? "M" : "L"}${x(quotes.length - arr.length + i)},${y(d.value!)}`)
    .join(" ");

  // 시그널 마커 (최근 60일 내)
  const recentDates = new Set(quotes.map((q) => q.date));
  const recentSignals = data.signals.filter((s) => recentDates.has(s.date));

  // Y축 그리드
  const yTicks = 5;
  const yStep = (max - min) / yTicks;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
      {/* Grid */}
      {Array.from({ length: yTicks + 1 }, (_, i) => {
        const val = min + yStep * i;
        return (
          <g key={i}>
            <line
              x1={pad.left}
              y1={y(val)}
              x2={W - pad.right}
              y2={y(val)}
              stroke="var(--border)"
              strokeWidth="0.5"
            />
            <text
              x={pad.left - 8}
              y={y(val) + 4}
              textAnchor="end"
              fontSize="10"
              fill="var(--text-secondary)"
            >
              ${val.toFixed(0)}
            </text>
          </g>
        );
      })}

      {/* X축 날짜 (10개 간격) */}
      {quotes
        .filter((_, i) => i % 10 === 0)
        .map((d, i) => (
          <text
            key={i}
            x={x(i * 10)}
            y={H - 5}
            textAnchor="middle"
            fontSize="9"
            fill="var(--text-secondary)"
          >
            {d.date.slice(5)}
          </text>
        ))}

      {/* Price line */}
      <path d={pricePath} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />

      {/* MA5 */}
      {ma5Path && (
        <path d={ma5Path} fill="none" stroke="var(--accent-blue)" strokeWidth="1" opacity="0.8" />
      )}

      {/* MA20 */}
      {ma20Path && (
        <path d={ma20Path} fill="none" stroke="var(--accent-purple)" strokeWidth="1" opacity="0.8" />
      )}

      {/* Signal markers */}
      {recentSignals.map((sig, i) => {
        const idx = quotes.findIndex((q) => q.date === sig.date);
        if (idx < 0) return null;
        return (
          <g key={i}>
            <circle
              cx={x(idx)}
              cy={y(sig.price)}
              r="5"
              fill={sig.type === "BUY" ? "var(--accent-green)" : "var(--accent-red)"}
              opacity="0.9"
            />
            <text
              x={x(idx)}
              y={y(sig.price) - 10}
              textAnchor="middle"
              fontSize="9"
              fontWeight="bold"
              fill={sig.type === "BUY" ? "var(--accent-green)" : "var(--accent-red)"}
            >
              {sig.type === "BUY" ? "B" : "S"}
            </text>
          </g>
        );
      })}

      {/* Legend */}
      <g transform={`translate(${W - 200}, ${pad.top + 10})`}>
        <line x1="0" y1="0" x2="20" y2="0" stroke="var(--text-primary)" strokeWidth="1.5" />
        <text x="25" y="4" fontSize="10" fill="var(--text-secondary)">종가</text>
        <line x1="0" y1="15" x2="20" y2="15" stroke="var(--accent-blue)" strokeWidth="1" />
        <text x="25" y="19" fontSize="10" fill="var(--text-secondary)">5일선</text>
        <line x1="0" y1="30" x2="20" y2="30" stroke="var(--accent-purple)" strokeWidth="1" />
        <text x="25" y="34" fontSize="10" fill="var(--text-secondary)">20일선</text>
      </g>
    </svg>
  );
}
