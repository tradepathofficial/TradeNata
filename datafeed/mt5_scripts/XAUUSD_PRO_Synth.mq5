#property strict
void OnStart()
{
   string SYM = "XAUUSD.PRO";
   if(!SymbolSelect(SYM, true)) { Print("XAUUSD_PRO_SYNTH: symbol not found"); return; }
   int fh = FileOpen("synth.bin", FILE_READ|FILE_BIN);
   if(fh == INVALID_HANDLE) { Print("XAUUSD_PRO_SYNTH: open fail ", GetLastError()); return; }
   int total = (int)(FileSize(fh) / 48);
   Print("XAUUSD_PRO_SYNTH: importing ", total, " M1 bars 2000-2005...");
   int CH = 100000; double dbuf[]; MqlRates rates[];
   ArrayResize(dbuf, CH*6); ArrayResize(rates, CH);
   int done = 0;
   while(done < total)
   {
      int cnt = MathMin(CH, total - done);
      if(FileReadArray(fh, dbuf, 0, cnt*6) != cnt*6) break;
      for(int i = 0; i < cnt; i++)
      {
         int b=i*6;
         rates[i].time=(datetime)(long)dbuf[b]; rates[i].open=dbuf[b+1]; rates[i].high=dbuf[b+2]; rates[i].low=dbuf[b+3]; rates[i].close=dbuf[b+4];
         rates[i].tick_volume=(long)dbuf[b+5]; rates[i].real_volume=0; rates[i].spread=0;
      }
      int res = CustomRatesUpdate(SYM, rates, cnt);
      if(res < 0) { Print("XAUUSD_PRO_SYNTH: fail at ", done, " err=", GetLastError()); break; }
      done += cnt;
   }
   FileClose(fh);
   Print("XAUUSD_PRO_SYNTH: DONE ", done, " bars");
}
