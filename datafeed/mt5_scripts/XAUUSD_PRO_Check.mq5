#property strict
void OnStart()
{
   string SYM = "XAUUSD.PRO";
   SymbolSelect(SYM, true);
   int fh = FileOpen("check_pro2.txt", FILE_WRITE|FILE_TXT|FILE_ANSI);
   ENUM_TIMEFRAMES tfs[] = {PERIOD_M1, PERIOD_M2, PERIOD_M3, PERIOD_M4, PERIOD_M5, PERIOD_M6, PERIOD_M10, PERIOD_M12, PERIOD_M15, PERIOD_M20, PERIOD_M30, PERIOD_H1, PERIOD_H2, PERIOD_H3, PERIOD_H4, PERIOD_H6, PERIOD_H8, PERIOD_H12, PERIOD_D1, PERIOD_W1, PERIOD_MN1};
   string names[] = {"M1","M2","M3","M4","M5","M6","M10","M12","M15","M20","M30","H1","H2","H3","H4","H6","H8","H12","D1","W1","MN1"};
   for(int i = 0; i < 21; i++)
   {
      long cid = ChartOpen(SYM, tfs[i]);
      long bars = 0; int tries = 0;
      while(tries < 40) { Sleep(150); bars = SeriesInfoInteger(SYM, tfs[i], SERIES_BARS_COUNT); if(bars > 0) break; tries++; }
      MqlRates r[]; int n = CopyRates(SYM, tfs[i], 0, 1, r);
      datetime first = (datetime)SeriesInfoInteger(SYM, tfs[i], SERIES_FIRSTDATE);
      datetime last = (datetime)SeriesInfoInteger(SYM, tfs[i], SERIES_LASTBAR_DATE);
      FileWrite(fh, names[i]+" chart="+IntegerToString((int)cid)+" bars="+IntegerToString((int)bars)+" copy="+IntegerToString(n)+" wait="+IntegerToString(tries)+" first="+TimeToString(first,TIME_DATE)+" last="+TimeToString(last,TIME_DATE));
      if(cid > 0) ChartClose(cid);
   }
   FileWrite(fh, "DONE");
   FileClose(fh);
}
