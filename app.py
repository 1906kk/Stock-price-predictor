import re
from datetime import datetime, timezone

import numpy as np
import yfinance as yf
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
CHART_RANGES = {"1mo": "1mo", "3mo": "3mo", "6mo": "6mo", "1y": "1y"}


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/stock/<symbol>")
def stock_data(symbol):
    symbol = symbol.upper()
    if not re.fullmatch(r"[A-Z0-9.^=-]{1,15}", symbol):
        return jsonify({"error": "Enter a valid ticker symbol."}), 400

    chart_range = request.args.get("range", "3mo")
    if chart_range not in CHART_RANGES:
        return jsonify({"error": "Choose a chart range of 1mo, 3mo, 6mo, or 1y."}), 400

    try:
        ticker = yf.Ticker(symbol)
        daily = ticker.history(period=CHART_RANGES[chart_range], interval="1d", auto_adjust=True)
        intraday = ticker.history(period="5d", interval="1m", auto_adjust=True)
        if daily.empty:
            return jsonify({"error": f"No price history found for {symbol}."}), 404

        closes = daily["Close"].dropna()
        if len(closes) < 2:
            return jsonify({"error": f"Not enough price history for {symbol}."}), 404

        price = float(intraday["Close"].dropna().iloc[-1]) if not intraday.empty else float(closes.iloc[-1])
        previous_close = float(closes.iloc[-2])
        x = np.arange(len(closes.tail(20)), dtype=float)
        y = closes.tail(20).to_numpy(dtype=float)
        slope, intercept = np.polyfit(x, y, 1)
        predicted = float(intercept + slope * len(y))

        chart_rows = daily.dropna(subset=["Open", "High", "Low", "Close"])
        history = [
            {
                "date": timestamp.strftime("%b %d"),
                "price": round(float(row["Close"]), 2),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
            }
            for timestamp, row in chart_rows.iterrows()
        ]

        try:
            info = ticker.get_info()
        except Exception:
            app.logger.exception("Unable to retrieve company details for %s", symbol)
            info = {}

        details = {
            "companyName": info.get("longName") or info.get("shortName"),
            "exchange": info.get("fullExchangeName") or info.get("exchange"),
            "currency": info.get("currency") or "USD",
            "sector": info.get("sector"),
            "industry": info.get("industry"),
            "marketCap": info.get("marketCap"),
            "weekLow": info.get("fiftyTwoWeekLow"),
            "weekHigh": info.get("fiftyTwoWeekHigh"),
            "dayOpen": info.get("open"),
            "dayHigh": info.get("dayHigh"),
            "dayLow": info.get("dayLow"),
            "volume": info.get("volume"),
        }

        return jsonify(
            {
                "symbol": symbol,
                "price": round(price, 2),
                "previousClose": round(previous_close, 2),
                "change": round(price - previous_close, 2),
                "changePercent": round((price - previous_close) / previous_close * 100, 2),
                "prediction": round(predicted, 2),
                "predictionChangePercent": round((predicted - price) / price * 100, 2),
                "history": history,
                "range": chart_range,
                "details": details,
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        )
    except Exception:
        app.logger.exception("Unable to retrieve stock data for %s", symbol)
        return jsonify({"error": f"Could not retrieve data for {symbol}. Please try again later."}), 502


if __name__ == "__main__":
    app.run(debug=False)
