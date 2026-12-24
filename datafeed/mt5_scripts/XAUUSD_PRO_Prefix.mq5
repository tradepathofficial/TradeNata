#property strict
void OnStart()
{
   string SYM = "XAUUSD.PRO";
   if(!SymbolSelect(SYM, true)) { Print("XAUUSD_PRO_PREFIX: symbol not found"); return; }
   int fh = FileOpen("pre.bin", FILE_READ|FILE_BIN);
   if(fh == INVALID_HANDLE) { Print("XAUUSD_PRO_PREFIX: FileOpen fail err=", GetLastError()); return; }
   int total = (int)(FileSize(fh) / 48);
   double dbuf[]; MqlRates rates[];
   ArrayResize(dbuf, total * 6); ArrayResize(rates, total);
   FileReadArray(fh, dbuf, 0, total * 6);
   FileClose(fh);
   for(int i = 0; i < total; i++)
   {
      int b = i * 6;
      rates[i].time = (datetime)(long)dbuf[b];
      rates[i].open = dbuf[b+1]; rates[i].high = dbuf[b+2]; rates[i].low = dbuf[b+3]; rates[i].close = dbuf[b+4];
      rates[i].tick_volume = (long)dbuf[b+5]; rates[i].real_volume = 0; rates[i].spread = 0;
   }
   int res = CustomRatesUpdate(SYM, rates, total);
   Print("XAUUSD_PRO_PREFIX: DONE ", total, " daily bars 2000-2005, res=", res, " err=", GetLastError());
   SymbolSelect(SYM, true);
}
