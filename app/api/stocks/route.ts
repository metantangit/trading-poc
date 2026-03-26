import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

const yf = new YahooFinance();

// 이동평균 계산
function calcMA(closes: number[], period: number) {
  return closes.map((_, i) => {
    if (i < period - 1) return null;
    const slice = closes.slice(i - period + 1, i + 1);
    return +(slice.reduce((a, b) => a + b, 0) / period).toFixed(2);
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol") || "AAPL";

  try {
    // Yahoo Finance에서 6개월 일봉 데이터
    const result = await yf.chart(symbol, {
      period1: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000),
      interval: "1d",
    });

    const quotes = result.quotes.filter(
      (q) => q.close != null && q.open != null
    );

    const data = quotes.map((q) => ({
      date: new Date(q.date).toISOString().split("T")[0],
      open: +q.open!.toFixed(2),
      high: +q.high!.toFixed(2),
      low: +q.low!.toFixed(2),
      close: +q.close!.toFixed(2),
      volume: q.volume || 0,
    }));

    const closes = data.map((d) => d.close);
    const shortMA = calcMA(closes, 5);
    const longMA = calcMA(closes, 20);

    // 매매 시그널 (골든크로스/데드크로스)
    const signals: {
      date: string;
      type: "BUY" | "SELL";
      price: number;
      reason: string;
    }[] = [];

    for (let i = 1; i < data.length; i++) {
      if (!shortMA[i] || !longMA[i] || !shortMA[i - 1] || !longMA[i - 1])
        continue;
      if (shortMA[i - 1]! <= longMA[i - 1]! && shortMA[i]! > longMA[i]!) {
        signals.push({
          date: data[i].date,
          type: "BUY",
          price: data[i].close,
          reason: "5일선이 20일선 상향 돌파 (골든크로스)",
        });
      }
      if (shortMA[i - 1]! >= longMA[i - 1]! && shortMA[i]! < longMA[i]!) {
        signals.push({
          date: data[i].date,
          type: "SELL",
          price: data[i].close,
          reason: "5일선이 20일선 하향 돌파 (데드크로스)",
        });
      }
    }

    // 현재 시그널
    const ls = shortMA[shortMA.length - 1];
    const ll = longMA[longMA.length - 1];
    const currentSignal =
      ls && ll ? (ls > ll ? "BUY" : ls < ll ? "SELL" : "HOLD") : "HOLD";

    const last = data[data.length - 1];
    const prev = data[data.length - 2];
    const change = +(last.close - prev.close).toFixed(2);
    const changePercent = +((change / prev.close) * 100).toFixed(2);

    // 간단 백테스트 (시그널 기반 수익률)
    let capital = 10000;
    let shares = 0;
    let buyPrice = 0;
    const trades: {
      type: string;
      date: string;
      price: number;
      profit?: number;
    }[] = [];

    for (const sig of signals) {
      if (sig.type === "BUY" && shares === 0) {
        shares = Math.floor(capital / sig.price);
        buyPrice = sig.price;
        capital -= shares * sig.price;
        trades.push({ type: "BUY", date: sig.date, price: sig.price });
      } else if (sig.type === "SELL" && shares > 0) {
        const profit = +((sig.price - buyPrice) * shares).toFixed(2);
        capital += shares * sig.price;
        trades.push({
          type: "SELL",
          date: sig.date,
          price: sig.price,
          profit,
        });
        shares = 0;
      }
    }

    // 미청산 포지션 현재가 반영
    const totalValue = capital + shares * last.close;
    const totalReturn = +(((totalValue - 10000) / 10000) * 100).toFixed(2);
    const winTrades = trades.filter(
      (t) => t.type === "SELL" && (t.profit || 0) > 0
    ).length;
    const totalSells = trades.filter((t) => t.type === "SELL").length;

    return NextResponse.json({
      symbol,
      data,
      shortMA: shortMA.map((v, i) => ({ date: data[i].date, value: v })),
      longMA: longMA.map((v, i) => ({ date: data[i].date, value: v })),
      signals,
      currentSignal,
      currentPrice: last.close,
      change,
      changePercent,
      backtest: {
        initialCapital: 10000,
        finalValue: +totalValue.toFixed(2),
        totalReturn,
        trades,
        totalTrades: trades.length,
        winRate: totalSells > 0 ? +((winTrades / totalSells) * 100).toFixed(0) : 0,
        holdingShares: shares,
      },
      meta: {
        name: result.meta?.shortName || symbol,
        currency: result.meta?.currency || "USD",
        exchange: result.meta?.exchangeName || "",
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
