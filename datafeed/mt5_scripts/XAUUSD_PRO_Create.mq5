#property strict
#property script_show_inputs false
// Membuat definisi custom symbol XAUUSD.PRO (tanpa impor bar).
// Setelah script dijalankan, copy file .hcc ke bases\Custom\history\XAUUSD.PRO\ lalu restart MT5.
void OnStart()
{
   string SYM = "XAUUSD.PRO";
   if(SymbolInfoInteger(SYM, SYMBOL_CUSTOM) && SymbolSelect(SYM, true))
   {
      Print("XAUUSD_PRO_CREATE: symbol sudah ada, pastikan file .hcc sudah dicopy. selected=", SymbolSelect(SYM, true));
      return;
   }
   CustomSymbolDelete(SYM);
   ResetLastError();
   if(!CustomSymbolCreate(SYM, "Custom\\TN", "XAUUSD TradeNata (2002-2026)"))
   {
      Print("XAUUSD_PRO_CREATE: gagal create err=", GetLastError());
      return;
   }
   CustomSymbolSetInteger(SYM, SYMBOL_DIGITS, 2);
   CustomSymbolSetDouble(SYM, SYMBOL_POINT, 0.01);
   CustomSymbolSetInteger(SYM, SYMBOL_TRADE_CALC_MODE, SYMBOL_CALC_MODE_FOREX);
   CustomSymbolSetInteger(SYM, SYMBOL_TRADE_MODE, SYMBOL_TRADE_MODE_FULL);
   CustomSymbolSetInteger(SYM, SYMBOL_TRADE_EXEMODE, SYMBOL_TRADE_EXECUTION_MARKET);
   CustomSymbolSetInteger(SYM, SYMBOL_FILLING_MODE, SYMBOL_FILLING_FOK|SYMBOL_FILLING_IOC);
   CustomSymbolSetInteger(SYM, SYMBOL_EXPIRATION_MODE, SYMBOL_EXPIRATION_GTC);
   CustomSymbolSetInteger(SYM, SYMBOL_ORDER_MODE, SYMBOL_ORDER_MARKET|SYMBOL_ORDER_LIMIT|SYMBOL_ORDER_STOP|SYMBOL_ORDER_STOP_LIMIT);
   CustomSymbolSetDouble(SYM, SYMBOL_TRADE_CONTRACT_SIZE, 100.0);
   CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_SIZE, 0.01);
   CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_VALUE, 1.0);
   CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_VALUE_PROFIT, 1.0);
   CustomSymbolSetDouble(SYM, SYMBOL_TRADE_TICK_VALUE_LOSS, 1.0);
   CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_MIN, 0.01);
   CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_MAX, 20000.0);
   CustomSymbolSetDouble(SYM, SYMBOL_VOLUME_STEP, 0.01);
   CustomSymbolSetInteger(SYM, SYMBOL_TRADE_STOPS_LEVEL, 0);
   CustomSymbolSetInteger(SYM, SYMBOL_SPREAD_FLOAT, false);
   CustomSymbolSetString(SYM, SYMBOL_CURRENCY_BASE, "XAU");
   CustomSymbolSetString(SYM, SYMBOL_CURRENCY_PROFIT, "USD");
   CustomSymbolSetString(SYM, SYMBOL_CURRENCY_MARGIN, "USD");
   datetime d0 = StringToTime("1970.01.01 00:00");
   datetime d1 = StringToTime("1970.01.01 23:59");
   for(int d = 0; d < 7; d++)
   {
      if(d == 6) continue;
      CustomSymbolSetSessionQuote(SYM, (ENUM_DAY_OF_WEEK)d, 0, d0, d1);
      CustomSymbolSetSessionTrade(SYM, (ENUM_DAY_OF_WEEK)d, 0, d0, d1);
   }
   bool sel = SymbolSelect(SYM, true);
   Print("XAUUSD_PRO_CREATE: DONE symbol dibuat, selected=", sel, ". Copy .hcc ke bases\\Custom\\history\\XAUUSD.PRO lalu restart MT5.");
   ChartRedraw();
}
