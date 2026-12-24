(function () {
  'use strict';
  var KEY = 'tradenata_currency_v1';
  var LIST = [
    ['USD', 'US Dollar'], ['IDR', 'Rupiah Indonesia'], ['EUR', 'Euro'], ['GBP', 'Pound Sterling'],
    ['JPY', 'Yen Jepang'], ['SGD', 'Dolar Singapura'], ['AUD', 'Dolar Australia'], ['CHF', 'Franc Swiss'],
    ['CNY', 'Yuan China'], ['MYR', 'Ringgit Malaysia'], ['HKD', 'Dolar Hong Kong'], ['THB', 'Baht Thailand'],
    ['PHP', 'Peso Filipina'], ['INR', 'Rupee India'], ['KRW', 'Won Korea'], ['AED', 'Dirham UEA'],
    ['SAR', 'Riyal Saudi'], ['CAD', 'Dolar Kanada'], ['NZD', 'Dolar Selandia Baru'], ['TRY', 'Lira Turki']
  ];
  var cur = { code: 'USD', rate: 1, rates: { USD: 1 } };
  window.TNCurrency = cur;
  cur.convert = function (p) { return p * (cur.rate || 1); };

  function apply() {
    try { if (window.TN && TN.renderSeries) TN.renderSeries(true); } catch (e) {}
    try { if (window.TNDraw && TNDraw.requestDraw) TNDraw.requestDraw(); } catch (e) {}
    try {
      if (window.TN && TN.updateHUD && TN.state && TN.state.rawCandles && TN.state.rawCandles.length) {
        var r = TN.state.rawCandles, last = r[r.length - 1];
        TN.updateHUD(last, last[0] + (TN.state.tzHours || 0) * 3600);
      }
    } catch (e) {}
  }
  cur.set = function (code) {
    code = String(code || 'USD').toUpperCase();
    if (!cur.rates[code]) code = 'USD';
    cur.code = code; cur.rate = cur.rates[code] || 1;
    try { localStorage.setItem(KEY, code); } catch (e) {}
    var lbl = document.getElementById('tnCurSel');
    if (lbl && lbl.value !== code) lbl.value = code;
    apply();
  };

  function buildUI() {
    if (document.getElementById('tnCurBox')) return;
    var stage = document.querySelector('.chart-stage') || document.getElementById('chartStage') || document.body;
    var box = document.createElement('div');
    box.id = 'tnCurBox';
    var sel = document.createElement('select');
    sel.id = 'tnCurSel';
    sel.title = 'Mata uang tampilan sumbu harga (konversi otomatis)';
    LIST.forEach(function (it) {
      var o = document.createElement('option'); o.value = it[0]; o.textContent = it[0]; o.title = it[1];
      sel.appendChild(o);
    });
    sel.value = cur.code;
    sel.addEventListener('change', function () { cur.set(sel.value); });
    box.appendChild(sel);
    stage.appendChild(box);
  }

  function init() {
    buildUI();
    var saved = 'USD';
    try { saved = localStorage.getItem(KEY) || 'USD'; } catch (e) {}
    fetch('/api/fx?_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.rates) {
          Object.keys(d.rates).forEach(function (k) { if (k !== 'USD' && d.rates[k] > 0) cur.rates[k] = d.rates[k]; });
          cur.rates.USD = 1;
          cur.set(saved);
        }
      })
      .catch(function () { cur.set(saved); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
