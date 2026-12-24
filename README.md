# TradeNata — Chart & Datafeed

Repo ini berisi dua proyek yang dipisah folder:

- **`chart/`** — aplikasi chart web TradeNata (UI TradingView-style, Pine Script runtime, drawing tools, multi-chart, Bittime bridge, XAU live feed, server PowerShell `server.ps1`). Jalankan: `powershell -ExecutionPolicy Bypass -File chart/server.ps1 -Port 8765` lalu buka `http://localhost:8765/`.
- **`datafeed/`** — pipeline data OHLC XAUUSD 2002–2026 (27 timeframe) + script MT5 custom symbol **XAUUSD.PRO** (Create/Import/Prefix/Synth/CopyTicks). Lihat `datafeed/README.md`.

## Kebutuhan
- Windows + PowerShell 5.1, Node.js, DuckDB CLI (untuk pipeline data).

## Kepemilikan data
Dataset OHLC XAUUSD 2002–2026 (27 timeframe) adalah **dataset internal TradeNata** yang disediakan melalui paket data resmi (BASIC / PROFESSIONAL / ENTERPRISE). File data tidak disertakan di repo GitHub; hubungi pemilik repositori untuk akses dataset.

## Status data
- M1: 2006-01-02 → 2026-12-23 UTC
- Prefix 2000–2005: OHLC harian (D1/W1/MN) + M1 sintetis untuk Strategy Tester
- Tick: arsip tick broker periode Okt–Des 2026 (tersedia di paket PROFESSIONAL/ENTERPRISE)
