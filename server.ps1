param([int]$Port = 4174, [string]$Root = (Join-Path $PSScriptRoot "dist"))
$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".m4a"  = "audio/mp4"
  ".mp3"  = "audio/mpeg"
  ".webp" = "image/webp"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
}
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $Port)
$listener.Start()
Write-Host "Kids Encyclopedia preview server running:" -ForegroundColor Green
Write-Host "  Local : http://127.0.0.1:$Port/" -ForegroundColor Cyan
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } | Select-Object -First 1 -ExpandProperty IPAddress)
if ($lanIp) { Write-Host "  iPad  : http://${lanIp}:$Port/" -ForegroundColor Cyan }
Write-Host "Press Ctrl+C to stop." -ForegroundColor DarkGray
try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 2000
      $client.SendTimeout = 5000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)
      $reqLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($reqLine)) { continue }
      $rangeHeader = $null
      while (($h = $reader.ReadLine()) -ne "" -and $h -ne $null) {
        if ($h -match '^Range:\s*bytes=(\d*)-(\d*)') {
          $rangeHeader = @($Matches[1], $Matches[2])
        }
      }
      $parts = $reqLine.Split(" ")
      $method = if ($parts.Length -ge 1) { $parts[0].ToUpper() } else { "GET" }
      $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
      $cleanPath = [System.Uri]::UnescapeDataString(($rawPath.Split("?")[0])).TrimStart("/")
      if ([string]::IsNullOrEmpty($cleanPath)) { $cleanPath = "index.html" }
      $filePath = Join-Path $Root ($cleanPath.Replace("/", "\"))
      if (!(Test-Path $filePath -PathType Leaf)) {
        $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $hdr = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
        $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
        $stream.Write($hdrBytes, 0, $hdrBytes.Length)
        if ($method -ne "HEAD") { $stream.Write($body, 0, $body.Length) }
      } else {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
        $ct = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { "application/octet-stream" }
        $allBytes = [System.IO.File]::ReadAllBytes($filePath)
        $total = $allBytes.Length
        if ($rangeHeader -and $total -gt 0) {
          $start = if ($rangeHeader[0] -ne "") { [int]$rangeHeader[0] } else { 0 }
          $end = if ($rangeHeader[1] -ne "") { [int]$rangeHeader[1] } else { $total - 1 }
          if ($end -ge $total) { $end = $total - 1 }
          if ($start -gt $end -or $start -lt 0) {
            $hdr = "HTTP/1.1 416 Range Not Satisfiable`r`nContent-Range: bytes */$total`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
          } else {
            $len = $end - $start + 1
            $hdr = "HTTP/1.1 206 Partial Content`r`nContent-Type: $ct`r`nAccept-Ranges: bytes`r`nContent-Range: bytes $start-$end/$total`r`nContent-Length: $len`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
            if ($method -ne "HEAD") { $stream.Write($allBytes, $start, $len) }
          }
        } else {
          $hdr = "HTTP/1.1 200 OK`r`nContent-Type: $ct`r`nAccept-Ranges: bytes`r`nContent-Length: $total`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
          $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
          $stream.Write($hdrBytes, 0, $hdrBytes.Length)
          if ($method -ne "HEAD") { $stream.Write($allBytes, 0, $total) }
        }
      }
      $stream.Flush()
    } catch {} finally { $client.Close() }
  }
} finally { $listener.Stop() }
