# Market Pulse - Stock Price Predictor

Market Pulse is a lightweight Python Flask dashboard for tracking Indian and global stocks. It displays recent prices, interactive line and candlestick charts, company information, browser-based price alerts, and an educational next-session trend estimate.

## Features

- Live NSE and BSE stock data through Yahoo Finance
- Quick picks for NIFTY 50, SENSEX, Jio Financial Services, Reliance Industries, and popular NSE stocks
- 1-month, 3-month, 6-month, and 1-year chart ranges
- Interactive line and candlestick charts
- Company, exchange, market-cap, volume, and 52-week price details
- Custom price-above and price-below alerts
- Browser notifications
- Locally calculated linear-trend estimates
- Responsive dark dashboard interface

## Tech Stack

- Python 3.10+
- Flask
- yfinance
- NumPy
- HTML, CSS, and JavaScript
- Chart.js

## Installation

```powershell
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd YOUR_REPOSITORY

py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000).

Replace `YOUR_USERNAME` and `YOUR_REPOSITORY` with your GitHub repository details.

## Usage

1. Enter a Yahoo Finance ticker or select a quick-pick symbol.
2. Choose a chart style and a 1-month, 3-month, 6-month, or 1-year range.
3. Hover over the chart to inspect stock prices or candlestick values.
4. Set an optional price-above or price-below alert.
5. Allow browser notifications if you want to receive alerts.

Ticker examples:

- NSE: `RELIANCE.NS`
- BSE: `RELIANCE.BO`
- NIFTY 50: `^NSEI`
- SENSEX: `^BSESN`

Jio Platforms is not separately listed. Reliance Industries (`RELIANCE.NS`) is its listed parent.

Alerts are saved in the current browser and checked once per minute while the selected ticker and dashboard tab remain open.

## How the Estimate Works

The application fits a linear trend to the last 20 adjusted daily closing prices and extrapolates it to produce an educational next-session estimate.

This estimate is not a reliable forecast and does not account for news, market sentiment, trading volume, economic events, or financial risk. It should not be used as the sole basis for investment decisions.

## Data and Privacy

Market data is retrieved from Yahoo Finance through `yfinance`. Provider availability and quote delays may vary.

Alert preferences are stored locally in the browser. The application does not store personal or alert data on a server.

## Project Structure

```text
stock-price-predictor/
|-- app.py
|-- requirements.txt
|-- README.md
|-- templates/
|   `-- index.html
`-- static/
    |-- app.js
    `-- style.css
```

## Disclaimer

This project is for educational purposes only and does not provide financial advice. Verify stock information through an authorized broker or exchange before making investment decisions.
