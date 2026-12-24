# Data folder (tidak di-commit)

File parquet 27 TF (M1..MN12) XAUUSD 2002–2026 (~497 MB) tidak disertakan di repo GitHub karena limit ukuran file.
Dataset merupakan dataset internal TradeNata yang disediakan dalam paket data resmi. Ikuti pipeline di `../datafeed/` (lihat `datafeed/README.md`) untuk membangun file parquet dari data mentah yang disediakan.

Taruh hasil parquet di folder `chart/data/` dengan nama `<TF>.parquet` (M1.parquet, M5.parquet, ..., D1.parquet, W1.parquet, MN.parquet).
