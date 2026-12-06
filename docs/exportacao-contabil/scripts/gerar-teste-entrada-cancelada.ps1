param([string]$Saida = 'teste-entrada-cancelada.txt', [string]$Empresa = '11222333000181', [int]$Num = 1010)
# Nota de ENTRADA cancelada: 1000 com o campo 41 (mesmo nome do 2000 campo 37 = situação) = 02, sem 1020/1030.
function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total; $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}
function Get-ChaveNfe([string]$cuf, [string]$aamm, [string]$cnpj, [int]$serie, [int]$numero) {
    $b = '{0}{1}{2}55{3:000}{4:000000000}1{5:00000000}' -f $cuf, $aamm, $cnpj, $serie, $numero, ($numero * 7 % 100000000)
    $s = 0; $p = 2
    for ($i = $b.Length - 1; $i -ge 0; $i--) { $s += [int]"$($b[$i])" * $p; $p = if ($p -eq 9) { 2 } else { $p + 1 } }
    $dv = 11 - ($s % 11); if ($dv -ge 10) { $dv = 0 }; "$b$dv"
}
$forn = '33444555000181'
$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))
$l.Add((New-Linha '1000' 97 @{ 2 = '36'; 3 = $forn; 5 = '100'; 6 = '1102'; 8 = "$Num"; 9 = '1'
    11 = '21/11/2026'; 12 = '21/11/2026'; 13 = '800,00'; 16 = 'C'; 17 = 'T'; 39 = '800,00'; 41 = '02'
    54 = (Get-ChaveNfe '31' '2611' $forn 1 $Num) }))
$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado ${Saida}: entrada $Num cancelada (campo 41 = 02)."