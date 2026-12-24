#property strict
#property script_show_inputs false

void OnStart()
{
   string SYM = "XAUUSD.PRO";
   if(!SymbolSelect(SYM, true))
   {
      CustomSymbolDelete(SYM);
      ResetLastError();
      if(!CustomSymbolCreate(SYM, "Custom\\TN", "XAUUSD TradeNata (2002-2026)")) { Print("XAUUSD_PRO: CustomSymbolCreate failed err=", GetLastError()); return; }
      CustomSymbolSetInteger(SYM, SYMBOL_DIGITS, 2);
      CustomSymbolSetDouble(SYM, SYMBOL_POINT, 0.01);
      CustomSymbolSetInteger(SYM, SYMBOL_TRADE_CALC_MODE, SYMBOL_CALC_MODE_FOREX);
      CustomSymbolSetInteger(SYM, SYMBOL_TRADE_MODE, SYMBOL_TRADE_MODE_FULL);
      CustomSymbolSetDouble(SYM, SYMBOL_TRADE_CONTRACT_SIZE, 100.0);
      CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_SIZE, 0.01);
      CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_VALUE, 1.0);
      CustomSymbolSetString(SYM, SYMBOL_CURRENCY_BASE, "XAU");
      CustomSymbolSetString(SYM, SYMBOL_CURRENCY_PROFIT, "USD");
      CustomSymbolSetString(SYM, SYMBOL_CURRENCY_MARGIN, "USD");
      CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_MIN, 0.01);
      CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_MAX, 20000.0);
      CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_STEP, 0.01);
      Print("XAUUSD_PRO: symbol baru dibuat");
   }
   else Print("XAUUSD_PRO: symbol sudah ada, lanjut impor rates");
   int fh = FileOpen("m1.bin", FILE_READ|FILE_BIN);
   if(fh == INVALID_HANDLE) { Print("XAUUSD_PRO: FileOpen fail err=", GetLastError()); return; }
   ulong fsz = FileSize(fh);
   int total = (int)(fsz / 48);
   Print("XAUUSD_PRO: importing ", total, " M1 bars...");
   int CH = 50000;
   double dbuf[]; MqlRates rates[];
   ArrayResize(dbuf, CH*6); ArrayResize(rates, CH);
   int done = 0;
   while(done < total)
   {
      int cnt = MathMin(CH, total - done);
      if(FileReadArray(fh, dbuf, 0, cnt*6) != cnt*6) { Print("read fail at ", done); break; }
      for(int i = 0; i < cnt; i++)
      {
         int b = i * 6;
         rates[i].time        = (datetime)(long)dbuf[b];
         rates[i].open        = dbuf[b+1];
         rates[i].high        = dbuf[b+2];
         rates[i].low         = dbuf[b+3];
         rates[i].close       = dbuf[b+4];
         rates[i].tick_volume = (long)dbuf[b+5];
         rates[i].real_volume = 0;
         rates[i].spread      = 0;
      }
      int res = CustomRatesUpdate(SYM, rates, cnt);
      if(res < 0) { Print("XAUUSD_PRO: update fail at ", done, " err=", GetLastError()); break; }
      done += cnt;
      if(done % 1000000 == 0) Print("XAUUSD_PRO: progress ", done, "/", total);
   }
   FileClose(fh);
   SymbolSelect(SYM, true);
   Print("XAUUSD_PRO: DONE ", done, " bars, last=", (long)dbuf[0], " sym selected=", SymbolSelect(SYM, true));
   ChartRedraw();
}
