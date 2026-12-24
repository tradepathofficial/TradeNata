# TUTORIAL — Memasang XAUUSD.PRO di MetaTrader 5 (Paket PROFESSIONAL / ENTERPRISE)

Paket ini berisi file siap pakai untuk MT5:
- `MT5_CustomSymbol_History/` → 27 file `.hcc` (history custom symbol XAUUSD.PRO 2000–2026)
- `MT5_Scripts/` → `XAUUSD_PRO_Create.mq5/.ex5` (buat definisi symbol), `XAUUSD_PRO_Import.mq5/.ex5` (impor M1 penuh dari binary), `XAUUSD_PRO_Prefix.mq5` (prefix harian 2000–2005), `XAUUSD_PRO_Synth.mq5` (M1 sintetis 2000–2005)
- `Ticks_Broker_Okt-Des_2026/` → real tick broker (XAUUSD.c) Okt–Des 2026 (`.tkc`)
- `Bars_CSV/` & `Bars_Parquet/` → data mentah 27 TF

> ⚠️ **WAJIB BACKUP** dulu folder data MT5-mu sebelum menyalin file apa pun.

---

## Langkah 1 — Cari folder data MT5
1. Buka MetaTrader 5.
2. Menu **File → Open Data Folder** (atau tekan Ctrl+Shift+D).
3. Folder terbuka di `%APPDATA%\MetaQuotes\Terminal\<ID_ACAK>\` — sebut ini **DATA**.
4. **Tutup MT5 dulu** sebelum copy file (File → Close / Exit).

## Langkah 2 — Copy history `.hcc`
1. Di dalam DATA, buka `bases\Custom\history\`. Jika folder `XAUUSD.PRO` belum ada, buat manual (nama harus persis `XAUUSD.PRO`).
2. Copy **semua 27 file `.hcc`** dari `MT5_CustomSymbol_History/` ke `DATA\bases\Custom\history\XAUUSD.PRO\`.
   - Jika sudah ada file lama di sana, timpa (overwrite) dan **hapus folder `cache`** di dalamnya.
   - Lakukan saat MT5 benar-benar tertutup; setelah membuka MT5 cek jumlah file `.hcc` di folder itu harus tetap 27. Jika berkurang, jalankan langkah 7 (impor via script) atau hubungi penyedia untuk file binary impor.

## Langkah 3 — Buat definisi symbol
1. Copy `XAUUSD_PRO_Create.ex5` (dan `.mq5` bila mau edit) ke `DATA\MQL5\Scripts\`.
2. Buka MT5 lagi → panel **Navigator** (Ctrl+N) → klik kanan **Scripts → Refresh**.
3. Double-click **XAUUSD_PRO_Create** (atau drag ke chart mana pun).
4. Di tab **Experts**, muncul log: `XAUUSD_PRO_CREATE: DONE symbol dibuat...`.
5. Di **Market Watch** (Ctrl+M) → klik kanan → **Show All** → cari grup **Custom → TN → XAUUSD.PRO**. Klik dua kali untuk buka chart.
6. Jika history belum muncul: **tutup MT5 lalu buka lagi** (MT5 membaca file `.hcc` saat startup).

> Cara alternatif (kalau tidak mau pakai script): `MT5_CustomSymbol_History/symbols.custom.dat` bisa disalin ke `DATA\bases\symbols.custom.dat` — **tapi ini menimpa semua definisi custom symbol lain** di terminal; hanya pakai kalau kamu tidak punya custom symbol lain.

## Langkah 4 — Cek timeframe
1. Buka chart XAUUSD.PRO, ganti TF di toolbar: M1, M5, M15, M30, H1, H4, D1, W1, MN — **semua TF** (M2, M3, M4, M6, M10, M12, M20, M45, H2, H3, H5, H6, H8, H12, D3, MN3, MN6, MN12 juga ada) dibangun MT5 otomatis dari M1.
2. Data: D1/W1/MN mulai 2000-08-30; M1 asli mulai 2006-01-02; M1 2000–2005 sintetis (turunan OHLC harian) untuk tester.
3. Jika chart kosong untuk TF lama: kanan-klik chart → **Refresh**, atau scroll ke kiri / tekan **End** lalu **Home**.

## Langkah 5 — Tick data (opsional)
1. Tutup MT5.
2. Copy file `202610.tkc`, `202611.tkc`, `202612.tkc` dari `Ticks_Broker_Okt-Des_2026/` ke `DATA\bases\Custom\ticks\XAUUSD.PRO\` (buat folder bila belum ada).
3. Buka MT5 lagi. Tick hanya tersedia Okt–Des 2026 (dari broker, simbol asal XAUUSD.c).

## Langkah 6 — Pakai di Strategy Tester
1. Buka **Strategy Tester** (Ctrl+R), pilih Expert Advisor-mu.
2. **Symbol: XAUUSD.PRO** · **Period: M1** · Date mis. 2006.01.02 – 2026.12.23.
3. **Modelling: pilih "1 minute OHLC"** (JANGAN "Every tick based on real ticks" — custom symbol tidak punya real tick history; kalau butuh tick, pakai periode Okt–Des 2026 setelah Langkah 5, dan Model "Every tick based on real ticks" tetap butuh tick yang cocok).
4. Klik **Start**. Jika muncul `no history data, stop testing` di tab Journal:
   - Pastikan tanggal mulai ≥ 2000.08.30 dan file `.hcc` sudah tercopy + MT5 sudah direstart.
   - Pastikan Modeling bukan "real ticks" untuk periode lama.

## Langkah 7 — Impor ulang dari CSV (kalau tidak memakai `.hcc`)
Jika kamu mau membangun ulang dari data mentah `Bars_CSV/M1.csv` (7,25 juta bar):
1. Tutup MT5. Konversi `M1.csv` ke format binary yang dibaca `XAUUSD_PRO_Import` (6 double per bar: t,o,h,l,c,v) — hubungi penyedia untuk file binary siap pakai (m1.bin) atau jalankan script konversi.
2. Copy `m1.bin` ke `DATA\MQL5\Files\`, lalu jalankan script `XAUUSD_PRO_Create` sekali (buat symbol) dan `XAUUSD_PRO_Import` (impor M1). Log: `XAUUSD_PRO: DONE 7251434 bars`.
3. Untuk prefix 2000–2005: jalankan `XAUUSD_PRO_Prefix` (dari pre.bin) lalu `XAUUSD_PRO_Synth` (dari synth.bin) — file biner prefix disediakan penyedia atas permintaan.

## Troubleshooting cepat
| Masalah | Penyebab | Solusi |
|---|---|---|
| Symbol tidak ada di Market Watch | belum jalankan Create / belum restart | Jalankan `XAUUSD_PRO_Create`, restart MT5, Market Watch → Show All |
| Chart kosong | `.hcc` belum dicopy ke `history\XAUUSD.PRO` | Copy ulang, restart |
| Tester: `no history data` | tanggal mulai < data M1 atau Model real ticks | Mulai ≥ 2000.08.30, Modeling = 1 minute OHLC |
| Tick tidak muncul | `.tkc` belum ada di `ticks\XAUUSD.PRO` | Copy 3 file .tkc, restart |
| Data 2000–2005 terlihat halus | M1 sintetis (bukan M1 asli) | Gunakan D1/W1/MN untuk periode itu, atau M1 mulai 2006 |

---
*Support: sertakan screenshot tab Journal/Experts saat lapor masalah.*
