param(
    [int]$Port = 8765
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$webDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$dataDir = Join-Path $webDir "data"
$duckExe = Join-Path $webDir "bin\duckdb.exe"

if (-not (Test-Path $duckExe)) {
    throw "duckdb.exe not found at $duckExe"
}

$validTFs = @("M1", "M2", "M3", "M4", "M5", "M6", "M10", "M12", "M15", "M20", "M30", "M45", "H1", "H2", "H3", "H4", "H5", "H6", "H8", "H12", "D1", "D3", "W1", "MN", "MN3", "MN6", "MN12")
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Pre-cache total counts per TF once at startup
$metaCache = @{}
foreach ($tf in $validTFs) {
    $pq = (Join-Path $dataDir "$tf.parquet") -replace '\\', '/'
    $sql = "SELECT count(*), min(t), max(t) FROM read_parquet('$pq');"
    $out = (& $duckExe -noheader -csv -c $sql) | Select-Object -First 1
    $parts = $out -split ','
    $metaCache[$tf] = @{
        total   = [int64]$parts[0]
        minTime = [int64]$parts[1]
        maxTime = [int64]$parts[2]
    }
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Output "XAUUSD_WEB_SERVER_READY $prefix"

function Send-Bytes {
    param($Resp, [byte[]]$Bytes, [string]$ContentType, [int]$StatusCode = 200)
    $Resp.StatusCode = $StatusCode
    $Resp.ContentType = $ContentType
    $Resp.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
    $Resp.Headers.Add("Pragma", "no-cache")
    $Resp.ContentLength64 = $Bytes.Length
    $Resp.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Resp.OutputStream.Close()
}

function Send-Text {
    param($Resp, [string]$Text, [string]$ContentType = "application/json; charset=utf-8", [int]$StatusCode = 200)
    $bytes = $utf8NoBom.GetBytes($Text)
    Send-Bytes -Resp $Resp -Bytes $bytes -ContentType $ContentType -StatusCode $StatusCode
}

$bittimeTfMap = @{
    "M1"  = "1min"
    "M5"  = "5min"
    "M15" = "15min"
    "M30" = "30min"
    "H1"  = "60min"
    "H2"  = "2h"
    "H4"  = "4h"
    "H8"  = "8h"
    "H12" = "12h"
    "D1"  = "1day"
    "W1"  = "1week"
}

$script:btKlineCache = @{}
$script:pqCache = @{}
# Pre-warm cache candle TF populer supaya buka chart pertama kali langsung cepat
try {
    $warmList = @(@('D1', 8000), @('H4', 4000), @('H1', 4000), @('M15', 4000), @('M5', 4000), @('M1', 4000))
    foreach ($w in $warmList) {
        $tfW = $w[0]; $limW = [int]$w[1]
        $pqW = (Join-Path $dataDir "$tfW.parquet") -replace '\\', '/'
        $sqlW = "SELECT COALESCE(json_group_array(json_array(t, round(o,3), round(h,3), round(l,3), round(c,3), v)), '[]') FROM (SELECT t,o,h,l,c,v FROM (SELECT t,o,h,l,c,v FROM read_parquet('$pqW') ORDER BY t DESC LIMIT $limW) ORDER BY t ASC);"
        $arrW = (& $duckExe -noheader -list -c $sqlW) -join ""
        if (-not $arrW) { $arrW = "[]" }
        $mW = $metaCache[$tfW]
        $payW = "{`"tf`":`"$tfW`",`"total`":$($mW.total),`"minTime`":$($mW.minTime),`"maxTime`":$($mW.maxTime),`"candles`":$arrW}"
        $script:pqCache["$tfW|$limW|desc||"] = @{ t = (Get-Date); payload = $payW }
    }
} catch {}
$script:goldCache = @{ t = [datetime]::MinValue; json = '' }
$script:goldTicksCache = @{ t = [datetime]::MinValue; json = '' }
$script:goldTickLog = New-Object System.Collections.ArrayList
$script:goldM1Cache = @{ t = [datetime]::MinValue; bars = $null; lastClose = 0.0 }
$script:fxCache = @{ t = [datetime]::MinValue; json = '' }
$bittimeAllowedPaths = @(
    "/api/v1/account",
    "/api/v1/openOrders",
    "/api/v1/order",
    "/api/v1/allOrders",
    "/api/v1/myTrades"
)

function Invoke-HttpRaw {
    param(
        [string]$Url,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [string]$Body = $null,
        [string]$ContentType = "application/x-www-form-urlencoded",
        [int]$TimeoutMs = 12000
    )
    $hreq = [System.Net.HttpWebRequest]::Create($Url)
    $hreq.Method = $Method
    $hreq.Timeout = $TimeoutMs
    $hreq.ReadWriteTimeout = $TimeoutMs
    $hreq.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) TradeNataTerminal/2.0"
    foreach ($k in $Headers.Keys) {
        $hreq.Headers.Add($k, [string]$Headers[$k])
    }
    if ($null -ne $Body -and ($Method -eq "POST" -or $Method -eq "PUT" -or $Method -eq "DELETE")) {
        $hreq.ContentType = $ContentType
        $bodyBytes = $utf8NoBom.GetBytes($Body)
        $hreq.ContentLength = $bodyBytes.Length
        $stream = $hreq.GetRequestStream()
        $stream.Write($bodyBytes, 0, $bodyBytes.Length)
        $stream.Close()
    }
    try {
        $hresp = $hreq.GetResponse()
        $sr = New-Object System.IO.StreamReader($hresp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $txt = $sr.ReadToEnd()
        $sr.Close()
        $code = [int]$hresp.StatusCode
        $hresp.Close()
        return @{ status = $code; body = $txt }
    } catch [System.Net.WebException] {
        $wresp = $_.Exception.Response
        if ($null -ne $wresp) {
            $sr = New-Object System.IO.StreamReader($wresp.GetResponseStream(), [System.Text.Encoding]::UTF8)
            $txt = $sr.ReadToEnd()
            $sr.Close()
            $code = [int]$wresp.StatusCode
            $wresp.Close()
            return @{ status = $code; body = $txt }
        }
        throw
    }
}

function Get-HmacSha256Hex {
    param([string]$Secret, [string]$Message)
    $hmac = New-Object System.Security.Cryptography.HMACSHA256
    $hmac.Key = $utf8NoBom.GetBytes($Secret)
    $hashBytes = $hmac.ComputeHash($utf8NoBom.GetBytes($Message))
    $hmac.Dispose()
    return ([System.BitConverter]::ToString($hashBytes) -replace '-', '').ToLowerInvariant()
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $resp = $ctx.Response
        try {
            $path = $req.Url.AbsolutePath

            if ($path -eq "/" -or $path -eq "/index.html" -or $path -eq "/index_legacy.html") {
                $file = if ($path -eq "/index_legacy.html") { Join-Path $webDir "index_legacy.html" } else { Join-Path $webDir "index.html" }
                $htmlTxt = [System.IO.File]::ReadAllText($file, $utf8NoBom)
                # anti-cache: semua ?v=<angka> diganti timestamp server saat ini tiap kali halaman diminta
                $stamp = [string][DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                $htmlTxt = [regex]::Replace($htmlTxt, '\?v=\d+', ('?v=' + $stamp))
                $bytes = $utf8NoBom.GetBytes($htmlTxt)
                Send-Bytes -Resp $resp -Bytes $bytes -ContentType "text/html; charset=utf-8"
                continue
            }

            if ($path -eq "/index_pro.html") {
                $file = Join-Path $webDir "index_pro.html"
                $bytes = [System.IO.File]::ReadAllBytes($file)
                Send-Bytes -Resp $resp -Bytes $bytes -ContentType "text/html; charset=utf-8"
                continue
            }

            if ($path -in @("/tradenata-chart-engine.js", "/drawing-suite.js", "/settings-suite.js", "/bittime-bridge.js", "/pine-studio.js", "/drag-suite.js", "/vendor/klinecharts.min.js", "/vendor/pinets.min.browser.es.js", "/vendor/klinecharts-pro.umd.js", "/pine-engine.js", "/multi-chart.js", "/chart-tabs.js", "/pattern-finder.js", "/xau-live.js", "/themes-suite.js", "/terminal-suite.js", "/extras-suite.js", "/more-suite.js", "/polish-suite.js", "/modal-skin.js", "/currency-suite.js")) {
                $file = Join-Path $webDir ($path.TrimStart('/'))
                $bytes = [System.IO.File]::ReadAllBytes($file)
                Send-Bytes -Resp $resp -Bytes $bytes -ContentType "application/javascript; charset=utf-8"
                continue
            }

            if ($path -in @("/drawing-suite.css", "/bittime-bridge.css", "/pine-studio.css", "/pattern-finder.css", "/brand.css", "/vendor/klinecharts-pro.css")) {
                $file = Join-Path $webDir ($path.TrimStart('/'))
                $bytes = [System.IO.File]::ReadAllBytes($file)
                Send-Bytes -Resp $resp -Bytes $bytes -ContentType "text/css; charset=utf-8"
                continue
            }

            if ($path -like "/assets/*.png" -and $path -notmatch '\.\.') {
                $af = Join-Path $webDir ($path.TrimStart('/') -replace '/', '\')
                if (Test-Path $af) {
                    $bytes = [System.IO.File]::ReadAllBytes($af)
                    Send-Bytes -Resp $resp -Bytes $bytes -ContentType "image/png"
                    continue
                }
            }

            if ($path -eq "/bittime-logo.ico") {
                $file = Join-Path $webDir "bittime-logo.ico"
                $bytes = [System.IO.File]::ReadAllBytes($file)
                Send-Bytes -Resp $resp -Bytes $bytes -ContentType "image/x-icon"
                continue
            }

            if ($path -eq "/api/bittime/symbols") {
                $nowUtc = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
                if (-not $script:btSymCacheJson -or ($nowUtc - $script:btSymCacheTs) -gt 30) {
                    $upSym = Invoke-HttpRaw -Url "https://m.bittime.com/kline-api/coin/symbolList?source=pc" -Method "GET" -TimeoutMs 12000
                    if ($upSym.status -eq 200 -and $upSym.body) {
                        $script:btSymCacheJson = $upSym.body
                        $script:btSymCacheTs = $nowUtc
                    }
                }
                if ($script:btSymCacheJson) {
                    Send-Text -Resp $resp -Text $script:btSymCacheJson
                } else {
                    Send-Text -Resp $resp -Text '{"code":"500","data":{}}' -StatusCode 502
                }
                continue
            }

            if ($path -eq "/api/meta") {
                $json = $metaCache | ConvertTo-Json -Depth 4 -Compress
                Send-Text -Resp $resp -Text $json
                continue
            }

            if ($path -eq "/api/bittime/candles") {
                $qs = $req.QueryString
                $sym = if ($qs["symbol"]) { $qs["symbol"].ToLowerInvariant() } else { "xautidr" }
                if ($sym -notmatch '^[a-z0-9]{4,24}$') {
                    Send-Text -Resp $resp -Text '{"error":"Invalid Bittime symbol"}' -StatusCode 400
                    continue
                }
                $tf = if ($qs["tf"]) { $qs["tf"].ToUpperInvariant() } else { "M15" }
                if (-not $bittimeTfMap.ContainsKey($tf)) {
                    Send-Text -Resp $resp -Text '{"error":"Invalid timeframe"}' -StatusCode 400
                    continue
                }
                $interval = $bittimeTfMap[$tf]
                $limit = 1000
                if ($qs["limit"]) {
                    $parsed = 0
                    if ([int]::TryParse($qs["limit"], [ref]$parsed)) {
                        $limit = [Math]::Max(20, [Math]::Min(1000, $parsed))
                    }
                }

                $url = "https://m.bittime.com/kline-api/kline/historyByPage/$sym/market_${sym}_kline_${interval}?limit=$limit"
                if ($qs["to"]) {
                    $toSec = [int64]0
                    if ([int64]::TryParse($qs["to"], [ref]$toSec) -and $toSec -gt 0) {
                        $endMs = $toSec * 1000
                        $url = "$url&endTime=$endMs"
                    }
                }
                # cache 60 detik (kurangi beban / hindari rate-limit Bittime saat Pattern Finder scan banyak pair)
                $ck = "$sym|$tf|$limit|$($qs['to'])"
                $noCache = ($qs['nocache'] -eq '1')
                $cEnt = if ($noCache) { $null } else { $script:btKlineCache[$ck] }
                if ($null -ne $cEnt -and ((Get-Date) - $cEnt.t).TotalSeconds -lt 60) {
                    Send-Text -Resp $resp -Text $cEnt.payload
                    continue
                }
                $up = Invoke-HttpRaw -Url $url -Method "GET" -TimeoutMs 12000
                if ($up.status -ne 200) {
                    Send-Text -Resp $resp -Text "{`"error`":`"Upstream Bittime HTTP $($up.status)`"}" -StatusCode 502
                    continue
                }
                $parsedJson = $up.body | ConvertFrom-Json
                $rawList = $parsedJson.data
                $byTime = @{}
                $ci = [System.Globalization.CultureInfo]::InvariantCulture
                $numStyle = [System.Globalization.NumberStyles]::Float
                if ($null -ne $rawList) {
                    foreach ($row in $rawList) {
                        if ($null -eq $row -or $row.Count -lt 6) { continue }
                        $t = [int64]$row[0]
                        # Bittime format: [ts, HIGH, OPEN, LOW, CLOSE, baseVol, quoteVol]
                        $h = [double]::Parse([string]$row[1], $numStyle, $ci)
                        $o = [double]::Parse([string]$row[2], $numStyle, $ci)
                        $l = [double]::Parse([string]$row[3], $numStyle, $ci)
                        $c = [double]::Parse([string]$row[4], $numStyle, $ci)
                        $v = [double]::Parse([string]$row[5], $numStyle, $ci)
                        if ($o -le 0 -or $c -le 0) { continue }
                        $hi = [Math]::Max([Math]::Max($h, $l), [Math]::Max($o, $c))
                        $lo = [Math]::Min([Math]::Min($h, $l), [Math]::Min($o, $c))
                        $byTime[$t] = @($t, $o, $hi, $lo, $c, $v)
                    }
                }
                $sortedKeys = $byTime.Keys | Sort-Object
                $sb = New-Object System.Text.StringBuilder
                [void]$sb.Append('[')
                $firstRow = $true
                $minT = 0; $maxT = 0; $cnt = 0
                foreach ($k in $sortedKeys) {
                    $r = $byTime[$k]
                    if ($cnt -eq 0) { $minT = $r[0] }
                    $maxT = $r[0]
                    $cnt++
                    if (-not $firstRow) { [void]$sb.Append(',') }
                    $firstRow = $false
                    [void]$sb.Append('[').Append($r[0]).Append(',')
                    [void]$sb.Append($r[1].ToString("G15", $ci)).Append(',')
                    [void]$sb.Append($r[2].ToString("G15", $ci)).Append(',')
                    [void]$sb.Append($r[3].ToString("G15", $ci)).Append(',')
                    [void]$sb.Append($r[4].ToString("G15", $ci)).Append(',')
                    [void]$sb.Append($r[5].ToString("G15", $ci)).Append(']')
                }
                [void]$sb.Append(']')
                $payload = "{`"tf`":`"$tf`",`"symbol`":`"$sym`",`"source`":`"bittime`",`"total`":$cnt,`"minTime`":$minT,`"maxTime`":$maxT,`"candles`":$($sb.ToString())}"
                if (-not $noCache) { $script:btKlineCache[$ck] = @{ t = (Get-Date); payload = $payload } }
                Send-Text -Resp $resp -Text $payload
                continue
            }

            if ($path -eq "/api/bittime/depth") {
                $qs = $req.QueryString
                $sym = if ($qs["symbol"]) { $qs["symbol"].ToLowerInvariant() } else { "xautidr" }
                if ($sym -notmatch '^[a-z0-9]{4,24}$') {
                    Send-Text -Resp $resp -Text '{"error":"Invalid Bittime symbol"}' -StatusCode 400
                    continue
                }
                $dRes = Invoke-HttpRaw -Url "https://m.bittime.com/kline-api/depths?symbol=$sym" -Method "GET" -TimeoutMs 10000
                $tRes = Invoke-HttpRaw -Url "https://m.bittime.com/kline-api/ticker?symbol=$sym" -Method "GET" -TimeoutMs 10000
                $dObj = if ($dRes.status -eq 200) { $dRes.body | ConvertFrom-Json } else { $null }
                $tObj = if ($tRes.status -eq 200) { $tRes.body | ConvertFrom-Json } else { $null }

                $asks = New-Object System.Collections.ArrayList
                $bids = New-Object System.Collections.ArrayList
                if ($dObj -and $dObj.data -and $dObj.data.tick) {
                    if ($dObj.data.tick.a) {
                        foreach ($item in ($dObj.data.tick.a | Select-Object -First 12)) {
                            [void]$asks.Add(@([string]$item[0], [string]$item[1], [string]$item[2]))
                        }
                    }
                    if ($dObj.data.tick.b) {
                        foreach ($item in ($dObj.data.tick.b | Select-Object -First 12)) {
                            [void]$bids.Add(@([string]$item[0], [string]$item[1], [string]$item[2]))
                        }
                    }
                }
                $ticker = if ($tObj -and $tObj.data -and $tObj.data.ticker) { $tObj.data.ticker } else { @{} }
                $outObj = @{
                    symbol = $sym
                    ticker = $ticker
                    asks   = $asks
                    bids   = $bids
                }
                Send-Text -Resp $resp -Text ($outObj | ConvertTo-Json -Depth 5 -Compress)
                continue
            }

            if ($path -eq "/api/bittime/proxy") {
                if ($req.HttpMethod -ne "POST") {
                    Send-Text -Resp $resp -Text '{"error":"POST required"}' -StatusCode 405
                    continue
                }
                $srBody = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
                $rawBody = $srBody.ReadToEnd()
                $srBody.Close()
                $payload = $rawBody | ConvertFrom-Json

                $apiKey = [string]$payload.apiKey
                $secretKey = [string]$payload.secretKey
                $method = if ($payload.method) { ([string]$payload.method).ToUpperInvariant() } else { "GET" }
                $apiPath = [string]$payload.path

                if (-not $apiKey -or -not $secretKey) {
                    Send-Text -Resp $resp -Text '{"error":"API Key dan Secret Key wajib diisi"}' -StatusCode 400
                    continue
                }
                if ($apiPath -notin $bittimeAllowedPaths) {
                    Send-Text -Resp $resp -Text '{"error":"Endpoint tidak diizinkan (hanya Spot Trade & Akun, tanpa Withdraw)"}' -StatusCode 403
                    continue
                }
                if ($method -notin @("GET", "POST", "DELETE")) {
                    Send-Text -Resp $resp -Text '{"error":"HTTP method tidak valid"}' -StatusCode 400
                    continue
                }

                $pairs = New-Object System.Collections.Generic.List[string]
                if ($null -ne $payload.params) {
                    foreach ($prop in $payload.params.PSObject.Properties) {
                        if ($null -ne $prop.Value -and ([string]$prop.Value).Length -gt 0) {
                            $kEnc = [System.Uri]::EscapeDataString([string]$prop.Name)
                            $vEnc = [System.Uri]::EscapeDataString([string]$prop.Value)
                            $pairs.Add("$kEnc=$vEnc")
                        }
                    }
                }
                $tsMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
                $pairs.Add("recvWindow=5000")
                $pairs.Add("timestamp=$tsMs")
                $queryStr = ($pairs -join "&")
                $sig = Get-HmacSha256Hex -Secret $secretKey -Message $queryStr
                $signedQuery = "$queryStr&signature=$sig"

                $headers = @{ "X-MBX-APIKEY" = $apiKey }
                if ($method -eq "POST") {
                    $targetUrl = "https://openapi.bittime.com$apiPath"
                    $up = Invoke-HttpRaw -Url $targetUrl -Method "POST" -Headers $headers -Body $signedQuery -ContentType "application/x-www-form-urlencoded" -TimeoutMs 12000
                } else {
                    $targetUrl = "https://openapi.bittime.com$apiPath`?$signedQuery"
                    $up = Invoke-HttpRaw -Url $targetUrl -Method $method -Headers $headers -TimeoutMs 12000
                }
                $respBody = if ($up.body) { $up.body } else { "{}" }
                Send-Text -Resp $resp -Text $respBody -StatusCode $up.status
                continue
            }

            if ($path -eq "/api/candles") {
                $qs = $req.QueryString
                $tf = if ($qs["tf"]) { $qs["tf"].ToUpper() } else { "D1" }
                if ($tf -notin $validTFs) {
                    Send-Text -Resp $resp -Text '{"error":"Invalid timeframe"}' -StatusCode 400
                    continue
                }

                $limit = 5000
                if ($qs["limit"]) {
                    $parsed = 0
                    if ([int]::TryParse($qs["limit"], [ref]$parsed)) {
                        $limit = [Math]::Max(50, [Math]::Min(40000, $parsed))
                    }
                }

                $dir = if ($qs["dir"] -eq "asc") { "asc" } else { "desc" }
                $whereClauses = @()
                if ($qs["from"]) {
                    $v = [int64]0
                    if ([int64]::TryParse($qs["from"], [ref]$v)) { $whereClauses += "t >= $v" }
                }
                if ($qs["to"]) {
                    $v = [int64]0
                    if ([int64]::TryParse($qs["to"], [ref]$v)) { $whereClauses += "t <= $v" }
                }
                $whereSql = if ($whereClauses.Count -gt 0) { "WHERE " + ($whereClauses -join " AND ") } else { "" }

                $pqKey = "$tf|$limit|$dir|$($qs['from'])|$($qs['to'])"
                $pqEnt = $script:pqCache[$pqKey]
                if ($null -ne $pqEnt -and ((Get-Date) - $pqEnt.t).TotalSeconds -lt 300) {
                    Send-Text -Resp $resp -Text $pqEnt.payload
                    continue
                }
                $pq = (Join-Path $dataDir "$tf.parquet") -replace '\\', '/'
                if ($dir -eq "desc") {
                    $sql = "SELECT COALESCE(json_group_array(json_array(t, round(o,3), round(h,3), round(l,3), round(c,3), v)), '[]') FROM (SELECT t,o,h,l,c,v FROM (SELECT t,o,h,l,c,v FROM read_parquet('$pq') $whereSql ORDER BY t DESC LIMIT $limit) ORDER BY t ASC);"
                } else {
                    $sql = "SELECT COALESCE(json_group_array(json_array(t, round(o,3), round(h,3), round(l,3), round(c,3), v)), '[]') FROM (SELECT t,o,h,l,c,v FROM read_parquet('$pq') $whereSql ORDER BY t ASC LIMIT $limit);"
                }

                $arrJson = (& $duckExe -noheader -list -c $sql) -join ""
                if (-not $arrJson) { $arrJson = "[]" }
                $meta = $metaCache[$tf]
                $payload = "{`"tf`":`"$tf`",`"total`":$($meta.total),`"minTime`":$($meta.minTime),`"maxTime`":$($meta.maxTime),`"candles`":$arrJson}"
                $script:pqCache[$pqKey] = @{ t = (Get-Date); payload = $payload }
                Send-Text -Resp $resp -Text $payload
                continue
            }

            if ($path -eq "/api/fx") {
                # Kurs mata uang (base USD) untuk konversi sumbu harga — cache 1 jam
                $fc = $script:fxCache
                if ($null -ne $fc -and $fc.json -and ((Get-Date) - $fc.t).TotalHours -lt 1) { Send-Text -Resp $resp -Text $fc.json; continue }
                $fRes = Invoke-HttpRaw -Url "https://open.er-api.com/v6/latest/USD" -Method "GET" -TimeoutMs 6000
                if ($fRes.status -eq 200 -and $fRes.body) {
                    try {
                        $fj = $fRes.body | ConvertFrom-Json
                        if ($fj.result -eq "success" -and $fj.rates) {
                            $out = "{`"base`":`"USD`",`"rates`":$($fj.rates | ConvertTo-Json -Compress)}"
                            $script:fxCache = @{ t = (Get-Date); json = $out }
                            Send-Text -Resp $resp -Text $out
                            continue
                        }
                    } catch {}
                }
                if ($fc -and $fc.json) { Send-Text -Resp $resp -Text $fc.json; continue }
                Send-Text -Resp $resp -Text '{"error":"fx unavailable"}' -StatusCode 502
                continue
            }

            if ($path -eq "/api/gold/price") {
                # Harga emas spot XAU/USD live (gold-api.com, cache 2 detik) — sumber live untuk chart XAUUSD
                $gc = $script:goldCache
                if ($null -ne $gc -and ((Get-Date) - $gc.t).TotalSeconds -lt 2 -and $gc.json) {
                    Send-Text -Resp $resp -Text $gc.json
                    continue
                }
                $gRes = Invoke-HttpRaw -Url "https://api.gold-api.com/price/XAU" -Method "GET" -TimeoutMs 7000
                if ($gRes.status -eq 200 -and $gRes.body) {
                    try {
                        $gj = $gRes.body | ConvertFrom-Json
                        $gp = [double]$gj.price
                        $gu = [string]$gj.updatedAt
                        if ($gp -gt 0) {
                            $outJson = "{`"price`":$($gp.ToString([System.Globalization.CultureInfo]::InvariantCulture)),`"updatedAt`":`"$gu`",`"source`":`"gold-api.com XAU spot`"}"
                            $script:goldCache = @{ t = (Get-Date); json = $outJson }
                            Send-Text -Resp $resp -Text $outJson
                            continue
                        }
                    } catch {}
                }
                Send-Text -Resp $resp -Text '{"error":"gold price unavailable"}' -StatusCode 502
                continue
            }

            if ($path -eq "/api/gold/ticks") {
                # Tick gabungan: spot XAU (gold-api.com) + alt PAXG/USDT (Gate.io) untuk gerakan sub-menit
                $tc = $script:goldTicksCache
                if ($null -ne $tc -and $tc.json -and ((Get-Date) - $tc.t).TotalSeconds -lt 0.45) {
                    Send-Text -Resp $resp -Text $tc.json
                    continue
                }
                $spot = 0.0; $spotAt = ""; $spotSrc = ""
                # 0) Swissquote XAU/USD public quotes — update tiap detik (sumber utama)
                $sRes = Invoke-HttpRaw -Url "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD" -Method "GET" -TimeoutMs 3000
                if ($sRes.status -eq 200 -and $sRes.body) {
                    try {
                        $sj = $sRes.body | ConvertFrom-Json
                        foreach ($blk in $sj) {
                            foreach ($spp in $blk.spreadProfilePrices) {
                                if ($spp.spreadProfile -eq "elite" -and $spp.bid -gt 0 -and $spp.ask -gt 0) {
                                    $spot = ([double]$spp.bid + [double]$spp.ask) / 2.0
                                    $spotSrc = "swissquote"
                                    break
                                }
                            }
                            if ($spot -gt 0) { break }
                        }
                        if ($spot -gt 0) { $spotAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ") }
                    } catch {}
                }
                $gc = $script:goldCache
                if ($spot -le 0 -and $null -ne $gc -and $gc.json -and ((Get-Date) - $gc.t).TotalSeconds -lt 2) {
                    try { $gj = $gc.json | ConvertFrom-Json; $spot = [double]$gj.price; $spotAt = [string]$gj.updatedAt; $spotSrc = "gold-api" } catch {}
                }
                if ($spot -le 0) {
                    $gRes = Invoke-HttpRaw -Url "https://api.gold-api.com/price/XAU" -Method "GET" -TimeoutMs 3000
                    if ($gRes.status -eq 200 -and $gRes.body) {
                        try {
                            $gj = $gRes.body | ConvertFrom-Json; $spot = [double]$gj.price; $spotAt = [string]$gj.updatedAt; $spotSrc = "gold-api"
                            if ($spot -gt 0) {
                                $oj = "{`"price`":$($spot.ToString([System.Globalization.CultureInfo]::InvariantCulture)),`"updatedAt`":`"$spotAt`",`"source`":`"gold-api.com XAU spot`"}"
                                $script:goldCache = @{ t = (Get-Date); json = $oj }
                            }
                        } catch {}
                    }
                }
                $alt = 0.0; $altSrc = ""
                # 1) Yahoo GC=F (gold futures) — dipakai hanya bila spot belum dapat
                if ($spot -le 0) {
                $yRes = Invoke-HttpRaw -Url "https://query1.finance.yahoo.com/v8/finance/chart/GC%3DF?interval=1m&range=1d" -Method "GET" -TimeoutMs 3500
                if ($yRes.status -eq 200 -and $yRes.body) {
                    try {
                        $yj = $yRes.body | ConvertFrom-Json
                        $mp = $yj.chart.result[0].meta.regularMarketPrice
                        if ($mp -gt 0) { $alt = [double]$mp; $altSrc = "yahoo:gc=f" }
                    } catch {}
                }
                if ($alt -le 0) {
                    # 2) fallback PAXG/USDT Gate.io
                    $aRes = Invoke-HttpRaw -Url "https://api.gateio.ws/api/v4/spot/tickers?currency_pair=PAXG_USDT" -Method "GET" -TimeoutMs 3000
                    if ($aRes.status -eq 200 -and $aRes.body) {
                        try { $aj = $aRes.body | ConvertFrom-Json; if ($aj -and $aj.Count -gt 0) { $alt = [double]$aj[0].last; $altSrc = "gate:paxg" } } catch {}
                    }
                }
                }
                if ($spot -le 0 -and $alt -le 0) { Send-Text -Resp $resp -Text '{"error":"gold ticks unavailable"}' -StatusCode 502; continue }
                if ($spot -gt 0) {
                    try {
                        $script:goldTickLog.Add(@{ t = [int64]([DateTimeOffset]::UtcNow.ToUnixTimeSeconds()); px = [double]$spot }) | Out-Null
                        while ($script:goldTickLog.Count -gt 14400) { $script:goldTickLog.RemoveAt(0) }
                    } catch {}
                }
                $culture = [System.Globalization.CultureInfo]::InvariantCulture
                $tks = "{`"spot`":$($spot.ToString($culture)),`"spotAt`":`"$spotAt`",`"spotSrc`":`"$spotSrc`",`"alt`":$($alt.ToString($culture)),`"altSrc`":`"$altSrc`"}"
                $script:goldTicksCache = @{ t = (Get-Date); json = $tks }
                Send-Text -Resp $resp -Text $tks
                continue
            }

            if ($path -eq "/api/gold/m1") {
                # Bar M1 XAUUSD dari Yahoo GC=F (futures emas, digeser basis ke level spot Swissquote) + tick spot sesi ini
                $cultureM1 = [System.Globalization.CultureInfo]::InvariantCulture
                $sinceM1 = [int64]0
                if ($req.QueryString["since"]) { [void][int64]::TryParse([string]$req.QueryString["since"], [ref]$sinceM1) }
                $mc = $script:goldM1Cache
                if ($null -eq $mc -or $null -eq $mc.bars -or ((Get-Date) - $mc.t).TotalSeconds -ge 15) {
                    $barsM1 = New-Object System.Collections.ArrayList
                    $lastCloseM1 = 0.0
                    $yRes = Invoke-HttpRaw -Url "https://query1.finance.yahoo.com/v8/finance/chart/GC%3DF?interval=1m&range=5d" -Method "GET" -TimeoutMs 9000
                    if ($yRes.status -eq 200 -and $yRes.body) {
                        try {
                            $yj = $yRes.body | ConvertFrom-Json
                            $rr = $yj.chart.result[0]
                            $tsA = $rr.timestamp; $qq = $rr.indicators.quote[0]
                            $ooA = $qq.open; $hhA = $qq.high; $llA = $qq.low; $ccA = $qq.close; $vvA = $qq.volume
                            $seenM1 = @{}
                            for ($i = 0; $i -lt $tsA.Count; $i++) {
                                $cv = $ccA[$i]
                                if ($null -eq $cv -or $null -eq $ooA[$i] -or $null -eq $hhA[$i] -or $null -eq $llA[$i]) { continue }
                                $bt = [int64]([math]::Floor([double]$tsA[$i] / 60.0) * 60.0)
                                $volM = 0.0; if ($null -ne $vvA[$i]) { $volM = [double]$vvA[$i] }
                                if ($seenM1.ContainsKey($bt)) {
                                    $ix = $seenM1[$bt]; $eb = $barsM1[$ix]
                                    if ([double]$llA[$i] -lt [double]$eb[3]) { $eb[3] = [double]$llA[$i] }
                                    if ([double]$hhA[$i] -gt [double]$eb[2]) { $eb[2] = [double]$hhA[$i] }
                                    $eb[4] = [double]$cv; $eb[5] = [double]$eb[5] + $volM
                                } else {
                                    $seenM1[$bt] = $barsM1.Count
                                    [void]$barsM1.Add(@($bt, [double]$ooA[$i], [double]$hhA[$i], [double]$llA[$i], [double]$cv, $volM))
                                }
                            }
                            if ($barsM1.Count -gt 0) { $lastCloseM1 = [double]$barsM1[$barsM1.Count - 1][4] }
                        } catch {}
                    }
                    if ($barsM1.Count -gt 0) {
                        $script:goldM1Cache = @{ t = (Get-Date); bars = $barsM1; lastClose = $lastCloseM1 }
                        $mc = $script:goldM1Cache
                    }
                }
                if ($null -eq $mc -or $null -eq $mc.bars -or $mc.bars.Count -eq 0) { Send-Text -Resp $resp -Text '{"error":"gold m1 unavailable"}' -StatusCode 502; continue }
                $spotM1 = 0.0
                $sResM1 = Invoke-HttpRaw -Url "https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/XAU/USD" -Method "GET" -TimeoutMs 2500
                if ($sResM1.status -eq 200 -and $sResM1.body) {
                    try {
                        $sjM1 = $sResM1.body | ConvertFrom-Json
                        foreach ($blk in $sjM1) {
                            foreach ($spp in $blk.spreadProfilePrices) {
                                if ($spp.spreadProfile -eq "elite" -and $spp.bid -gt 0 -and $spp.ask -gt 0) { $spotM1 = ([double]$spp.bid + [double]$spp.ask) / 2.0; break }
                            }
                            if ($spotM1 -gt 0) { break }
                        }
                    } catch {}
                }
                $deltaM1 = 0.0
                if ($spotM1 -gt 0 -and $mc.lastClose -gt 0) { $deltaM1 = $spotM1 - $mc.lastClose }
                $sb = New-Object System.Text.StringBuilder
                [void]$sb.Append('{"src":"yahoo-gcf+swissquote","spot":').Append($spotM1.ToString($cultureM1)).Append(',"delta":').Append($deltaM1.ToString($cultureM1)).Append(',"bars":[')
                $firstM1 = $true; $lastTM1 = [int64]0
                foreach ($b in $mc.bars) {
                    if ([int64]$b[0] -lt $sinceM1) { continue }
                    if (-not $firstM1) { [void]$sb.Append(',') }
                    $firstM1 = $false
                    [void]$sb.Append('[').Append([int64]$b[0]).Append(',').Append((([double]$b[1] + $deltaM1).ToString("0.###", $cultureM1))).Append(',').Append((([double]$b[2] + $deltaM1).ToString("0.###", $cultureM1))).Append(',').Append((([double]$b[3] + $deltaM1).ToString("0.###", $cultureM1))).Append(',').Append((([double]$b[4] + $deltaM1).ToString("0.###", $cultureM1))).Append(',').Append([int64][math]::Round([double]$b[5])).Append(']')
                    $lastTM1 = [int64]$b[0]
                }
                $tickBarsM1 = @{}
                if ($null -ne $script:goldTickLog) {
                    foreach ($tk in $script:goldTickLog) {
                        if ([int64]$tk.t -le $lastTM1 -or [int64]$tk.t -lt $sinceM1) { continue }
                        $mb = [int64]([math]::Floor([double]$tk.t / 60.0) * 60.0)
                        $pxT = [double]$tk.px
                        if ($tickBarsM1.ContainsKey($mb)) { $tb = $tickBarsM1[$mb]; if ($pxT -gt $tb[2]) { $tb[2] = $pxT }; if ($pxT -lt $tb[3]) { $tb[3] = $pxT }; $tb[4] = $pxT }
                        else { $tickBarsM1[$mb] = @($mb, $pxT, $pxT, $pxT, $pxT, 1) }
                    }
                }
                foreach ($k in ($tickBarsM1.Keys | Sort-Object)) {
                    $tb = $tickBarsM1[$k]
                    if (-not $firstM1) { [void]$sb.Append(',') }
                    $firstM1 = $false
                    [void]$sb.Append('[').Append($tb[0]).Append(',').Append(([double]$tb[1]).ToString("0.###", $cultureM1)).Append(',').Append(([double]$tb[2]).ToString("0.###", $cultureM1)).Append(',').Append(([double]$tb[3]).ToString("0.###", $cultureM1)).Append(',').Append(([double]$tb[4]).ToString("0.###", $cultureM1)).Append(',1]')
                }
                [void]$sb.Append(']}')
                Send-Text -Resp $resp -Text $sb.ToString()
                continue
            }

            Send-Text -Resp $resp -Text '{"error":"Not found"}' -StatusCode 404
        } catch {
            try {
                $errMsg = ($_.Exception.Message -replace '"', '\"' -replace "`r|`n", " ")
                Send-Text -Resp $resp -Text "{`"error`":`"$errMsg`"}" -StatusCode 500
            } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
