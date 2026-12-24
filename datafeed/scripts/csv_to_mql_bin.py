#!/usr/bin/env python3
"""Konversi M1.csv (t,o,h,l,c,v) ke binary 6-double per bar untuk XAUUSD_PRO_Import.mq5.
Pemakaian: python csv_to_mql_bin.py M1.csv m1.bin
"""
import sys, struct
src, dst = sys.argv[1], sys.argv[2]
pack = struct.Struct("<6d").pack
n = 0
with open(src, encoding="utf-8") as fi, open(dst, "wb") as fo:
    buf = []
    for line in fi:
        p = line.strip().split(",")
        if len(p) < 6: continue
        try:
            buf.append(pack(float(p[0]), float(p[1]), float(p[2]), float(p[3]), float(p[4]), float(p[5])))
        except ValueError:
            continue
        n += 1
        if len(buf) >= 20000: fo.write(b"".join(buf)); buf.clear()
    if buf: fo.write(b"".join(buf))
print("bars:", n)
