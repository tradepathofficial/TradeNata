#property strict
void OnStart()
{
   string SRC = "XAUUSD.c", DST = "XAUUSD.PRO";
   SymbolSelect(SRC, true); SymbolSelect(DST, true);
   int fh = FileOpen("copy_ticks.txt", FILE_WRITE|FILE_TXT|FILE_ANSI);
   datetime d = D'2026.10.01 00:00';
   datetime endD = D'2026.12.24 00:00';
   long total = 0; int dayNo = 0;
   while(d < endD)
   {
      datetime d2 = d + 86400;
      MqlTick ticks[];
      int n = CopyTicksRange(SRC, ticks, COPY_TICKS_ALL, (ulong)d*1000, (ulong)d2*1000);
      if(n > 0)
      {
         int added = CustomTicksAdd(DST, ticks, n);
         total += (added >= 0 ? added : 0);
         FileWrite(fh, TimeToString(d, TIME_DATE)+" src="+IntegerToString(n)+" added="+IntegerToString(added)+" err="+IntegerToString(GetLastError())+" total="+IntegerToString((int)total));
         FileFlush(fh);
      }
      d = d2; dayNo++;
      Sleep(50);
   }
   FileWrite(fh, "DONE total="+IntegerToString((int)total));
   FileClose(fh);
}
