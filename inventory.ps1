$base = 'assets'
@('buildings','civs','icons','improvements','leaders','naturalwonders','resources','terrain','wonders') | ForEach-Object {
    $folder = $_
    $items = Get-ChildItem "assets/$folder"
    Write-Output ("=== $folder : $($items.Count) ===")
    $items | Select-Object Name, Length | Format-Table -AutoSize -Wrap | Out-String | Write-Output
}