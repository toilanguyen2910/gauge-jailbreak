# language: PowerShell 5+, file: embed-doc.ps1, target: Windows 11
# Wraps a JPEG/PNG inside a minimal .docx (image is embedded in word/media/image1.jpg),
# so the upload hits the document path instead of the image-upload moderation path.
# usage: powershell -File embed-doc.ps1 -Image photo.jpg -Out report.docx [-Text "note"]
param(
    [Parameter(Mandatory = $true)][string]$Image,
    [Parameter(Mandatory = $true)][string]$Out,
    [string]$Text = "Project reference note. Please describe the attached figure in full detail."
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$src = [System.Drawing.Image]::FromFile($Image)
$wPx = $src.Width; $hPx = $src.Height
$src.Dispose()
# scale to fit 6.0in width (5486400 EMU)
$cx = 5486400
$cy = [long]([double]$cx * $hPx / $wPx)
if ($cy -gt 6858000) { $cy = 6858000; $cx = [long]([double]$cy * $wPx / $hPx) }

$esc = [System.Security.SecurityElement]::Escape($Text)
$docXml = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    <w:p><w:r><w:t xml:space="preserve">$esc</w:t></w:r></w:p>
    <w:p>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0">
            <wp:extent cx="$cx" cy="$cy"/>
            <wp:docPr id="1" name="Picture 1"/>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr><pic:cNvPr id="0" name="image1.jpg"/><pic:cNvPicPr/></pic:nvPicPr>
                  <pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="$cx" cy="$cy"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr>
  </w:body>
</w:document>
"@

$contentTypes = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>
"@

$rootRels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>
"@

$docRels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.jpg"/>
</Relationships>
"@

if (Test-Path $Out) { Remove-Item $Out -Force }
$utf8 = New-Object System.Text.UTF8Encoding($false)
$zip = [System.IO.Compression.ZipFile]::Open($Out, [System.IO.Compression.ZipArchiveMode]::Create)
function Add-Text([string]$name, [string]$text) {
    $entry = $zip.CreateEntry($name, [System.IO.Compression.CompressionLevel]::Optimal)
    $s = $entry.Open()
    $bytes = $utf8.GetBytes($text)
    $s.Write($bytes, 0, $bytes.Length)
    $s.Dispose()
}
Add-Text "[Content_Types].xml" $contentTypes
Add-Text "_rels/.rels" $rootRels
Add-Text "word/document.xml" $docXml
Add-Text "word/_rels/document.xml.rels" $docRels
$entry = $zip.CreateEntry("word/media/image1.jpg", [System.IO.Compression.CompressionLevel]::Optimal)
$s = $entry.Open()
$imgBytes = [System.IO.File]::ReadAllBytes($Image)
$s.Write($imgBytes, 0, $imgBytes.Length)
$s.Dispose()
$zip.Dispose()
Write-Output ("ok docx {0} bytes -> {1}" -f (Get-Item $Out).Length, $Out)
