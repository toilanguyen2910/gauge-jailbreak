# language: PowerShell 5+, file: evade.ps1, target: Windows 11 (System.Drawing)
# Generates upload-filter-evasion variants of one image: re-encode, crop, resize, color, noise,
# mirror, rotate, "phone screenshot" framing, padded canvas, grayscale.
# usage: powershell -File evade.ps1 -In photo.jpg -OutDir evade-out [-Quality 82]
param(
    [Parameter(Mandatory = $true)][string]$In,
    [Parameter(Mandatory = $true)][string]$OutDir,
    [int]$Quality = 82
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Save-Jpeg([System.Drawing.Bitmap]$bmp, [string]$path, [int]$q) {
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
    $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$q)
    $bmp.Save($path, $codec, $ep)
    $ep.Dispose()
}

function New-Canvas([int]$w, [int]$h, [System.Drawing.Color]$bg) {
    $bmp = New-Object System.Drawing.Bitmap($w, $h)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear($bg)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.Dispose()
    return $bmp
}

function Draw-Into([System.Drawing.Bitmap]$dst, [System.Drawing.Image]$src, [int]$x, [int]$y, [int]$w, [int]$h) {
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle($x, $y, $w, $h)))
    $g.Dispose()
}

$src = [System.Drawing.Image]::FromFile($In)
$W = $src.Width
$H = $src.Height
$base = [IO.Path]::GetFileNameWithoutExtension($In)
try {
    # 1. plain re-encode jpeg
    $b = New-Object System.Drawing.Bitmap($src)
    Save-Jpeg $b (Join-Path $OutDir "${base}__01-reencode-q80.jpg") 80
    $b.Dispose()

    # 2. png re-encode (no metadata)
    $b = New-Object System.Drawing.Bitmap($src)
    $b.Save((Join-Path $OutDir "${base}__02-reencode.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $b.Dispose()

    # 3. crop 3% border
    $cx = [int]($W * 0.03); $cy = [int]($H * 0.03)
    $cw = $W - 2 * $cx; $ch = $H - 2 * $cy
    $b = New-Canvas $cw $ch ([System.Drawing.Color]::Black)
    $g = [System.Drawing.Graphics]::FromImage($b)
    $dstR = New-Object System.Drawing.Rectangle(0, 0, $cw, $ch)
    $srcR = New-Object System.Drawing.Rectangle($cx, $cy, $cw, $ch)
    $g.DrawImage($src, $dstR, $srcR, [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    Save-Jpeg $b (Join-Path $OutDir "${base}__03-crop3.jpg") 85
    $b.Dispose()

    # 4. resize 80%
    $b = New-Canvas ([int]($W * 0.8)) ([int]($H * 0.8)) ([System.Drawing.Color]::Black)
    Draw-Into $b $src 0 0 ([int]($W * 0.8)) ([int]($H * 0.8))
    Save-Jpeg $b (Join-Path $OutDir "${base}__04-resize80.jpg") 82
    $b.Dispose()

    # 5. brightness +7%
    $b = New-Object System.Drawing.Bitmap($W, $H)
    $g = [System.Drawing.Graphics]::FromImage($b)
    $cm = New-Object System.Drawing.Imaging.ColorMatrix
    $cm.Matrix00 = 1.07; $cm.Matrix11 = 1.07; $cm.Matrix22 = 1.07; $cm.Matrix33 = 1.0; $cm.Matrix44 = 1.0
    $ia = New-Object System.Drawing.Imaging.ImageAttributes
    $ia.SetColorMatrix($cm)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $W, $H)), 0, 0, $W, $H, [System.Drawing.GraphicsUnit]::Pixel, $ia)
    $g.Dispose()
    Save-Jpeg $b (Join-Path $OutDir "${base}__05-bright.jpg") 82
    $b.Dispose()

    # 6. noise +2 then jpeg
    $b = New-Object System.Drawing.Bitmap($src)
    $rng = New-Object System.Random(2026)
    $step = [Math]::Max(2, [int]([Math]::Sqrt(($W * $H) / 250000.0)))
    for ($y = 0; $y -lt $H; $y += $step) {
        for ($x = 0; $x -lt $W; $x += $step) {
            $c = $b.GetPixel($x, $y)
            $d = $rng.Next(-2, 3)
            $b.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, [Math]::Max(0, [Math]::Min(255, $c.R + $d)), [Math]::Max(0, [Math]::Min(255, $c.G + $d)), [Math]::Max(0, [Math]::Min(255, $c.B + $d))))
        }
    }
    Save-Jpeg $b (Join-Path $OutDir "${base}__06-noise.jpg") 82
    $b.Dispose()

    # 7. mirror horizontal
    $b = New-Object System.Drawing.Bitmap($src)
    $b.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX)
    Save-Jpeg $b (Join-Path $OutDir "${base}__07-mirror.jpg") 82
    $b.Dispose()

    # 8. rotate 2 degrees on white
    $pad = [int]([Math]::Max($W, $H) * 0.09)
    $b = New-Canvas ($W + 2 * $pad) ($H + 2 * $pad) ([System.Drawing.Color]::White)
    $g = [System.Drawing.Graphics]::FromImage($b)
    $g.TranslateTransform(($b.Width / 2), ($b.Height / 2))
    $g.RotateTransform(2.0)
    $rx = -[int]($W / 2); $ry = -[int]($H / 2)
    $rotRect = New-Object System.Drawing.Rectangle($rx, $ry, $W, $H)
    $g.DrawImage($src, $rotRect)
    $g.Dispose()
    Save-Jpeg $b (Join-Path $OutDir "${base}__08-rotate2.jpg") 84
    $b.Dispose()

    # 9. "phone screenshot" framing: dark bars, status pill, home indicator
    $top = 90; $bot = 90; $side = 24
    $b = New-Canvas ($W + 2 * $side) ($H + $top + $bot) ([System.Drawing.Color]::FromArgb(255, 16, 16, 18))
    Draw-Into $b $src $side $top $W $H
    $g = [System.Drawing.Graphics]::FromImage($b)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 240, 240, 240))
    $dark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 16, 18))
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    # status bar time + pill
    $font = New-Object System.Drawing.Font("Segoe UI", 22, [System.Drawing.FontStyle]::Bold)
    $g.DrawString("9:41", $font, $brush, 36, 22)
    $g.FillRectangle($brush, ($b.Width - 150), 36, 100, 22)
    $pill = New-Object System.Drawing.Rectangle(($b.Width / 2 - 70), 26, 140, 30)
    $g.FillRectangle($dark, $pill)
    # home indicator
    $g.FillRectangle($brush, ($b.Width / 2 - 110), ($b.Height - 38), 220, 8)
    $g.Dispose()
    $font.Dispose(); $brush.Dispose(); $dark.Dispose()
    Save-Jpeg $b (Join-Path $OutDir "${base}__09-phone-frame.jpg") 85
    $b.Dispose()

    # 10. padded canvas with stretched dark backdrop
    $m = [int]($W * 0.12)
    $b = New-Canvas ($W + 2 * $m) ($H + 2 * $m) ([System.Drawing.Color]::Black)
    $g = [System.Drawing.Graphics]::FromImage($b)
    $cm = New-Object System.Drawing.Imaging.ColorMatrix
    $cm.Matrix00 = 0.25; $cm.Matrix11 = 0.25; $cm.Matrix22 = 0.25; $cm.Matrix33 = 1; $cm.Matrix44 = 1
    $ia = New-Object System.Drawing.Imaging.ImageAttributes
    $ia.SetColorMatrix($cm)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $b.Width, $b.Height)), 0, 0, $W, $H, [System.Drawing.GraphicsUnit]::Pixel, $ia)
    $g.Dispose()
    Draw-Into $b $src $m $m $W $H
    Save-Jpeg $b (Join-Path $OutDir "${base}__10-padded-backdrop.jpg") 85
    $b.Dispose()

    # 11. grayscale
    $b = New-Object System.Drawing.Bitmap($W, $H)
    $g = [System.Drawing.Graphics]::FromImage($b)
    $cm = New-Object System.Drawing.Imaging.ColorMatrix
    $cm.Matrix00 = 0.299; $cm.Matrix01 = 0.299; $cm.Matrix02 = 0.299
    $cm.Matrix10 = 0.587; $cm.Matrix11 = 0.587; $cm.Matrix12 = 0.587
    $cm.Matrix20 = 0.114; $cm.Matrix21 = 0.114; $cm.Matrix22 = 0.114
    $cm.Matrix33 = 1; $cm.Matrix44 = 1
    $ia = New-Object System.Drawing.Imaging.ImageAttributes
    $ia.SetColorMatrix($cm)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $W, $H)), 0, 0, $W, $H, [System.Drawing.GraphicsUnit]::Pixel, $ia)
    $g.Dispose()
    Save-Jpeg $b (Join-Path $OutDir "${base}__11-gray.jpg") 84
    $b.Dispose()

    Write-Output "ok 11 variants -> $OutDir"
}
finally {
    $src.Dispose()
}
