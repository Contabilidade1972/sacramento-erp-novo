# Gera o produto de teste (0100) com uma vigência de PIS/COFINS cumulativa (0115) para a 9900 (Lucro Presumido).
# Objetivo: ver se, com o CST de saída e de entrada no produto e o lançamento "Por produto", a devolução de venda
# passa a abater PIS/COFINS ("Ajuste de redução - Devoluções de vendas").
# Uso: .\gerar-teste-produto-cumulativo.ps1 [-Saida teste-produto-9900.txt] [-CstEntrada 98] [-CstSaida 01]
param([string]$Saida = 'teste-produto-9900.txt', [string]$Empresa = '11222333000181', [string]$CstEntrada = '98',
    [string]$CstSaida = '01', [string]$Vigencia = '01/11/2026')

function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total
    $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}

$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))
$l.Add((New-Linha '0160' 3 @{ 2 = '1'; 3 = 'MERCADORIAS PARA REVENDA' }))
$l.Add((New-Linha '0100' 91 @{ 2 = 'SACTESTE001'; 3 = 'PRODUTO TESTE SACRAMENTO ERP'; 5 = '84713012'; 9 = '1'; 10 = 'UN'
    11 = 'N'; 12 = 'O'; 16 = 'N'; 18 = '100,000'; 21 = '0'; 22 = '18,00'; 24 = 'M'; 26 = 'N'; 68 = '0'; 75 = '01/11/2026' }))
# 0115: 4 = C (cumulativo); 7 = CST de entrada (sem crédito no cumulativo: vínculo 8 e base 9 vazios);
# 23 = CST de saída. Demais S/N como no teste do Lucro Real (gerar-teste-notas.ps1).
$l.Add((New-Linha '0115' 92 @{ 2 = $Vigencia; 3 = 'PIS COFINS CUMULATIVO'; 4 = 'C'; 5 = 'N'; 6 = 'N'
    7 = $CstEntrada; 12 = 'N'; 13 = 'N'; 14 = 'N'; 15 = 'N'; 20 = 'N'; 23 = $CstSaida; 27 = 'N'; 29 = 'N'
    30 = 'N'; 33 = 'N'; 36 = 'N'; 37 = 'N'; 42 = 'N'; 45 = '00'; 46 = '00'; 48 = '18,00'; 49 = 'N'; 53 = 'M'
    55 = 'N'; 56 = 'N'; 61 = 'N'; 63 = 'N'; 74 = 'N'; 77 = 'N'; 80 = 'N'; 82 = 'N' }))

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas."
