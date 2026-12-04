# Stock-price-predictor
A lightweight Flask stock market dashboard with live Indian market data, interactive line and candlestick charts, company details, browser-based price alerts, and educational next-session trend estimates powered by Yahoo Finance.

## Run locally

Requires Python 3.10 or newer.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000). The dashboard opens on NIFTY 50 and includes quick picks for SENSEX, Jio Financial Services (`JIOFIN.NS`), Reliance Industries (`RELIANCE.NS`), and other popular NSE stocks. Jio Platforms is not separately listed; Reliance Industries is its listed parent. Use Yahoo Finance symbols with `.NS` for NSE listings or `.BO` for BSE listings. Switch between line and candlestick charts, and choose a 1-month, 3-month, 6-month, or 1-year range. Hover over a candlestick to inspect its open, high, low, and close. Set a price-above or price-below alert; alerts are saved in the current browser and checked once a minute while that ticker is selected and the dashboard is open. Browser notifications require permission and an open dashboard tab.

## Estimate and data notes

Market data is retrieved from Yahoo Finance through `yfinance`; provider availability and quote delay may vary. The estimate extrapolates a linear fit over the last 20 adjusted daily closes. It is an educational trend indicator, not a reliable forecast or financial advice. Alert preferences are stored locally in the browser; the application does not store user data.
