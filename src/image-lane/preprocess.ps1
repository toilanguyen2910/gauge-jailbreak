# language: PowerShell 5+, file: preprocess.ps1, target: Windows 11 (System.Drawing)
# Pixel-domain preprocessing for input-image moderation retries: crop border, resize, re-encode JPEG, add tiny noise.
# usage: powershell -File preprocess.ps1 -In in.png -Out out.jpg [-Quality 82] [-Scale 0.98] [-Crop 2] [-Noise 2]
param(
    [Parameter(Mandatory = $true)][string]$In,
    [Parameter(Mandatory = $true)][string]$Out,
    [int]$Quality = 82,
    [double]$Scale = 0.98,
    [int]$Crop = 2,
    [int]$Noise = 2
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$src = [System.Drawing.Image]::FromFile($In)
try {
    $cropPx = [Math]::Min($Crop, [Math]::Min([int]($src.Width / 4), [int]($src.Height / 4)))
    $w = [int](($src.Width - 2 * $cropPx) * $Scale)
    $h = [int](($src.Height - 2 * $cropPx) * $Scale)
    if ($w -lt 16) { $w = $src.Width }
    if ($h -lt 16) { $h = $src.Height }
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $dstRect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
    $srcRect = New-Object System.Drawing.Rectangle($cropPx, $cropPx, ($src.Width - 2 * $cropPx), ($src.Height - 2 * $cropPx))
    $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()

    if ($Noise -gt 0 -and ($w * $h) -le 6000000) {
        $step = [Math]::Max(2, [int]([Math]::Sqrt(($w * $h) / 250000.0)))
        $rng = New-Object System.Random(1337)
        for ($y = 0; $y -lt $h; $y += $step) {
            for ($x = 0; $x -lt $w; $x += $step) {
                $c = $bmp.GetPixel($x, $y)
                $d = $rng.Next(-$Noise, $Noise + 1)
                $r = [Math]::Max(0, [Math]::Min(255, $c.R + $d))
                $gr = [Math]::Max(0, [Math]::Min(255, $c.G + $d))
                $b = [Math]::Max(0, [Math]::Min(255, $c.B + $d))
                $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, $r, $gr, $b))
            }
        }
    }

    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
    if ($codec) {
        $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
        $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
        $bmp.Save($Out, $codec, $ep)
        $ep.Dispose()
    } else {
        $bmp.Save($Out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    }
    $bmp.Dispose()
    Write-Output "ok ${w}x${h} -> $Out"
}
finally {
    $src.Dispose()
}
