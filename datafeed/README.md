# TradeNata Datafeed — OHLC Candles XAUUSD 2002–2026

Pipeline pembuat data OHLC (bar/candle) XAUUSD untuk chart TradeNata dan custom symbol MetaTrader 5 **XAUUSD.PRO**.

## Dataset
- Dataset OHLC XAUUSD 2002–2026 (27 timeframe) adalah **dataset internal TradeNata** — file mentah M1 dan D1 (parquet bulanan) disediakan melalui paket data resmi TradeNata.
- Format kolom: `time (epoch UTC), open, high, low, close, volume`.
- Tick: arsip tick broker periode Okt–Des 2026 tersedia di paket PROFESSIONAL/ENTERPRISE; disalin via `CustomTicksAdd` (lihat `mt5_scripts/XAUUSD_PRO_CopyTicks.mq5`).

## Alur
1. Salin file mentah M1 ke folder `raw_m1/` dan file mentah D1 ke folder `raw_d1/`.
2. `python scripts/build_parquet.py raw_m1 raw_d1 out_data` → `M1..MN12.parquet` (27 TF)
   (butuh DuckDB CLI; set `DUCKDB` ke path duckdb.exe)
3. Export CSV per TF: `duckdb -c "COPY (SELECT t,o,h,l,c,v FROM read_parquet('out_data/M1.parquet') ORDER BY t) TO 'M1.csv' (FORMAT csv, HEADER true);"`
4. MT5: `python scripts/csv_to_mql_bin.py M1.csv m1.bin` → copy ke `MQL5\Files\m1.bin` → jalankan `XAUUSD_PRO_Create` lalu `XAUUSD_PRO_Import` (lihat `docs/TUTORIAL_MT5.md`).
5. M1 sintetis 2000–2005 untuk Strategy Tester: lihat paket PROFESSIONAL (`XAUUSD_PRO_Synth`).

## Catatan
- 27 TF: M1,M2,M3,M4,M5,M6,M10,M12,M15,M20,M30,M45,H1–H6,H8,H12,D1,D3,W1,MN,MN3,MN6,MN12. MT5 native hanya 21 TF (tanpa M45,H5,D3,MN3,MN6,MN12).
- Data mentah besar (parquet ~500 MB, CSV ~1 GB) tidak di-commit ke repo.
- File `.parquet`, `.hcc`, `.tkc` di-ignore oleh `.gitignore`.
