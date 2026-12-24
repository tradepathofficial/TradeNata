#!/usr/bin/env python3
"""Gabung file parquet bulanan -> M1.parquet, lalu resample ke 27 TF.
Butuh duckdb CLI (set DUCKDB env atau taruh duckdb.exe di PATH).
Pemakaian: python build_parquet.py <folder_raw_m1> <folder_raw_d1> <folder_output_data>
"""
import sys, os, subprocess

TF_SEC = {"M1":60,"M2":120,"M3":180,"M4":240,"M5":300,"M6":360,"M10":600,"M12":720,"M15":900,"M20":1200,"M30":1800,"M45":2700,
          "H1":3600,"H2":7200,"H3":10800,"H4":14400,"H5":18000,"H6":21600,"H8":28800,"H12":43200,"D1":86400,"D3":259200,"W1":604800}
def db(args):
    exe = os.environ.get("DUCKDB", "duckdb")
    r = subprocess.run([exe] + args, capture_output=True, text=True)
    if r.returncode != 0: raise SystemExit(r.stderr)
    return r.stdout

def bucket(tf):
    if tf in TF_SEC:
        s = TF_SEC[tf]
        if tf == "W1": return "(((t - 345600) // 604800) * 604800 + 345600)"
        return f"((t // {s}) * {s})"
    return {"MN": "CAST(epoch(CAST(date_trunc('month', to_timestamp(t)) AS TIMESTAMP)) AS BIGINT)",
            "MN3":"CAST(epoch(CAST(date_trunc('quarter', to_timestamp(t)) AS TIMESTAMP)) AS BIGINT)",
            "MN6":"CAST(epoch(CAST(make_date(CAST(year(to_timestamp(t)) AS INT), CASE WHEN month(to_timestamp(t)) <= 6 THEN 1 ELSE 7 END, 1) AS TIMESTAMP)) AS BIGINT)",
            "MN12":"CAST(epoch(CAST(date_trunc('year', to_timestamp(t)) AS TIMESTAMP)) AS BIGINT)"}[tf]

def main():
    raw1, rawd, out = sys.argv[1], sys.argv[2], sys.argv[3]
    os.makedirs(out, exist_ok=True)
    m1 = os.path.join(out, "M1.parquet"); d1 = os.path.join(out, "D1.parquet")
    db(["-c", f"COPY (SELECT DISTINCT time AS t, open AS o, high AS h, low AS l, close AS c, CAST(volume AS BIGINT) AS v FROM read_parquet('{raw1}/*.parquet') ORDER BY t) TO '{m1}' (FORMAT PARQUET);"])
    # D1: pakai file daily mentah (prefix 2000+) + fallback dari M1 belum disertakan di script sederhana ini
    print("M1 siap:", m1)
    for tf in list(TF_SEC) + ["MN","MN3","MN6","MN12"]:
        if tf == "D1":
            db(["-c", f"COPY (SELECT DISTINCT time AS t, open AS o, high AS h, low AS l, close AS c, CAST(volume AS DOUBLE) AS v FROM read_parquet('{rawd}/*.parquet') ORDER BY t) TO '{out}/D1.parquet' (FORMAT PARQUET);"])
            continue
        ex = bucket(tf)
        sql = f"COPY (SELECT b AS t, arg_min(o,t) AS o, max(h) AS h, min(l) AS l, arg_max(c,t) AS c, CAST(sum(v) AS DOUBLE) AS v FROM (SELECT t,o,h,l,c,v,{ex} AS b FROM read_parquet('{m1}')) GROUP BY b ORDER BY b) TO '{out}/{tf}.parquet' (FORMAT PARQUET);"
        db(["-c", sql]); print("  selesai", tf)

if __name__ == "__main__":
    main()
