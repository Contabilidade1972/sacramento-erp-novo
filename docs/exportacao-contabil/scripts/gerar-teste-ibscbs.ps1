# Gera um teste de IBS/CBS (fase de teste 2026: IBS 0,10%, CBS 0,90%) para a 9900 (Lucro Presumido),
# com os campos do leiaute oficial (Central de Soluções 672, consultada em 06/12/2026):
#   0115 campos 85–88: cClassTrib de IBS e de CBS e "usa a tabela de cClassTrib vinculada ao NCM/NBS" (S/N)
#   2030 campos 111–118: IBS cClassTrib, base, alíquota, valor; CBS cClassTrib, base, alíquota, valor
# Pré-requisitos no sistema contábil: impostos 183/184 nos Parâmetros, "Faz controle de estoque" e 183/184 no acumulador.
# Base de cálculo (regra do sistema contábil): valor do item - ICMS - PIS - COFINS.
# Uso: .\gerar-teste-ibscbs.ps1 [-Saida teste-ibscbs-9900.txt] [-NumSai 2101] [-ClassTrib 000001]
#   -EntradaServico -> em vez da venda: compra 1101 (acumulador 100, 1030 campos 104–111) e NFS-e 3101
#                      (acumulador 300, sem itens: registros 3100 = IBS e 3110 = CBS, campos 2–5)
param([string]$Saida = 'teste-ibscbs-9900.txt', [string]$Empresa = '11222333000181', [int]$NumSai = 2101,
    [string]$ClassTrib = '000001', [decimal]$AliqIbs = 0.10, [decimal]$AliqCbs = 0.90, [switch]$EntradaServico,
    [int]$NumEnt = 1101, [int]$NumServ = 3101)

function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total
    $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}
function Get-CnpjDv([string]$base12) {
    $p1 = 5,4,3,2,9,8,7,6,5,4,3,2; $p2 = 6,5,4,3,2,9,8,7,6,5,4,3,2
    $s = 0; for ($i = 0; $i -lt 12; $i++) { $s += [int]"$($base12[$i])" * $p1[$i] }
    $d1 = if (($s % 11) -lt 2) { 0 } else { 11 - ($s % 11) }
    $b13 = "$base12$d1"
    $s = 0; for ($i = 0; $i -lt 13; $i++) { $s += [int]"$($b13[$i])" * $p2[$i] }
    $d2 = if (($s % 11) -lt 2) { 0 } else { 11 - ($s % 11) }
    "$b13$d2"
}
function Get-ChaveNfe([string]$cuf, [string]$aamm, [string]$cnpj, [int]$serie, [int]$numero) {
    $b = '{0}{1}{2}55{3:000}{4:000000000}1{5:00000000}' -f $cuf, $aamm, $cnpj, $serie, $numero, ($numero * 7 % 100000000)
    $s = 0; $p = 2
    for ($i = $b.Length - 1; $i -ge 0; $i--) { $s += [int]"$($b[$i])" * $p; $p = if ($p -eq 9) { 2 } else { $p + 1 } }
    $dv = 11 - ($s % 11); if ($dv -ge 10) { $dv = 0 }
    "$b$dv"
}
$br = [System.Globalization.CultureInfo]::GetCultureInfo('pt-BR')
function Get-Dec([decimal]$v, [int]$casas = 2) { $v.ToString("F$casas", $br) }

$cliente = Get-CnpjDv '445556660001'
$bh = '3106200'
$valor = [decimal]1500; $icms = [decimal]270; $pis = [decimal]9.75; $cof = [decimal]45
$base = $valor - $icms - $pis - $cof                              # 1.175,25
$vIbs = [math]::Round($base * $AliqIbs / 100, 2, [MidpointRounding]::AwayFromZero)
$vCbs = [math]::Round($base * $AliqCbs / 100, 2, [MidpointRounding]::AwayFromZero)

$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))
$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')

if ($EntradaServico) {
    $fornecedor = Get-CnpjDv '334445550001'
    # Compra para revenda (acumulador 100, CFOP 1102): 10 un x 100,00; ICMS 18% = 180,00. Base IBS/CBS = 1000 - 180
    $bE = [decimal]820
    $iE = [math]::Round($bE * $AliqIbs / 100, 2, [MidpointRounding]::AwayFromZero)
    $cE = [math]::Round($bE * $AliqCbs / 100, 2, [MidpointRounding]::AwayFromZero)
    $l.Add((New-Linha '1000' 97 @{ 2 = '36'; 3 = $fornecedor; 5 = '100'; 6 = '1102'; 8 = "$NumEnt"; 9 = '1'
        11 = '08/11/2026'; 12 = '08/11/2026'; 13 = '1000,00'; 16 = 'C'; 17 = 'T'; 39 = '1000,00'
        54 = (Get-ChaveNfe '31' '2611' $fornecedor 1 $NumEnt) }))
    $l.Add((New-Linha '1020' 19 @{ 2 = '1'; 4 = '1000,00'; 5 = '18,00'; 6 = '180,00'; 11 = '1000,00' }))
    $l.Add((New-Linha '1030' 119 @{ 2 = 'SACTESTE001'; 3 = '10,00'; 4 = '1000,00'; 6 = '1000,00'; 7 = '1'
        8 = '08/11/2026'; 10 = '0'; 11 = '1000,00'; 13 = '1000,00'; 15 = '18,00'; 22 = '180,00'; 27 = '100,000000'
        34 = '1102'; 56 = 'S'; 57 = 'UN'; 60 = '1000,00'
        104 = $ClassTrib; 105 = (Get-Dec $bE); 106 = (Get-Dec $AliqIbs); 107 = (Get-Dec $iE)
        108 = $ClassTrib; 109 = (Get-Dec $bE); 110 = (Get-Dec $AliqCbs); 111 = (Get-Dec $cE) }))
    # NFS-e municipal (espécie 39, acumulador 300): 2.000,00, ISS 5% = 100,00. Base IBS/CBS = 2000 - ISS
    $bS = [decimal]1900
    $iS = [math]::Round($bS * $AliqIbs / 100, 2, [MidpointRounding]::AwayFromZero)
    $cS = [math]::Round($bS * $AliqCbs / 100, 2, [MidpointRounding]::AwayFromZero)
    $l.Add((New-Linha '3000' 32 @{ 2 = '39'; 3 = '44555666000181'; 4 = 'MG'; 5 = '300'; 6 = '1'
        7 = "$NumServ"; 8 = '1'; 10 = '22/11/2026'; 11 = '22/11/2026'; 12 = '2000,00'
        15 = 'E'; 16 = 'E'; 17 = 'E'; 18 = 'E'; 19 = '3106200'; 29 = '2000,00'; 30 = '0,00' }))
    $l.Add((New-Linha '3020' 11 @{ 2 = '3'; 4 = '2000,00'; 5 = '5,00'; 6 = '100,00'; 9 = '2000,00' }))
    $l.Add((New-Linha '3100' 5 @{ 2 = $ClassTrib; 3 = (Get-Dec $bS); 4 = (Get-Dec $AliqIbs); 5 = (Get-Dec $iS) }))
    $l.Add((New-Linha '3110' 5 @{ 2 = $ClassTrib; 3 = (Get-Dec $bS); 4 = (Get-Dec $AliqCbs); 5 = (Get-Dec $cS) }))
    [System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
    Write-Output "Gerado $Saida. Compra ${NumEnt}: IBS $(Get-Dec $iE), CBS $(Get-Dec $cE). Servico ${NumServ}: IBS $(Get-Dec $iS), CBS $(Get-Dec $cS)."
    return
}

$l.Add((New-Linha '0160' 3 @{ 2 = '1'; 3 = 'MERCADORIAS PARA REVENDA' }))
$l.Add((New-Linha '0100' 91 @{ 2 = 'SACTESTE001'; 3 = 'PRODUTO TESTE SACRAMENTO ERP'; 5 = '84713012'; 9 = '1'; 10 = 'UN'
    11 = 'N'; 12 = 'O'; 16 = 'N'; 18 = '100,000'; 21 = '0'; 22 = '18,00'; 24 = 'M'; 26 = 'N'; 68 = '0'; 75 = '01/11/2026' }))
# Mesma vigência cumulativa do teste anterior (01/11/2026), agora com o cClassTrib de IBS/CBS (85–88)
$l.Add((New-Linha '0115' 92 @{ 2 = '01/11/2026'; 3 = 'PIS COFINS CUMULATIVO IBS CBS'; 4 = 'C'; 5 = 'N'; 6 = 'N'
    7 = '98'; 12 = 'N'; 13 = 'N'; 14 = 'N'; 15 = 'N'; 20 = 'N'; 23 = '01'; 27 = 'N'; 29 = 'N'
    30 = 'N'; 33 = 'N'; 36 = 'N'; 37 = 'N'; 42 = 'N'; 45 = '00'; 46 = '00'; 48 = '18,00'; 49 = 'N'; 53 = 'M'
    55 = 'N'; 56 = 'N'; 61 = 'N'; 63 = 'N'; 74 = 'N'; 77 = 'N'; 80 = 'N'; 82 = 'N'; 83 = 'N'; 84 = 'N'
    85 = $ClassTrib; 86 = $ClassTrib; 87 = 'N'; 88 = 'N' }))

# Venda (acumulador 200 com 183/184, CFOP 5102): 4 un x 375,00; ICMS 18%, PIS 0,65%, COFINS 3%
$l.Add((New-Linha '2000' 77 @{ 2 = '36'; 3 = $cliente; 4 = '200'; 5 = '5102'; 7 = 'MG'; 9 = "$NumSai"; 10 = '1'
    12 = '12/11/2026'; 13 = '12/11/2026'; 14 = '1500,00'; 17 = $bh; 18 = 'C'; 31 = '1500,00'
    45 = (Get-ChaveNfe '31' '2611' $Empresa 1 $NumSai); 52 = '01'; 54 = '1500,00'; 55 = '1500,00'
    56 = '0,65'; 57 = '3,00'; 67 = 'P' }))
$l.Add((New-Linha '2020' 14 @{ 2 = '1'; 4 = '1500,00'; 5 = '18,00'; 6 = '270,00'; 9 = '1500,00' }))
$l.Add((New-Linha '2020' 14 @{ 2 = '4'; 4 = '1500,00'; 5 = '0,65'; 6 = '9,75'; 9 = '1500,00' }))
$l.Add((New-Linha '2020' 14 @{ 2 = '5'; 4 = '1500,00'; 5 = '3,00'; 6 = '45,00'; 9 = '1500,00' }))
$l.Add((New-Linha '2030' 126 @{ 2 = 'SACTESTE001'; 3 = '4,00'; 4 = '1500,00'; 6 = '1500,00'; 7 = '1'
    8 = '12/11/2026'; 9 = '0'; 10 = '1500,00'; 12 = '1500,00'; 14 = '18,00'; 23 = '270,00'; 27 = '375,000'
    48 = '1'; 49 = '1500,00'; 50 = '0,6500'; 51 = '9,75'; 52 = '1'; 53 = '1500,00'
    54 = '3,0000'; 55 = '45,00'; 59 = 'S'; 60 = 'UN'; 62 = '1500,00'
    111 = $ClassTrib; 112 = (Get-Dec $base); 113 = (Get-Dec $AliqIbs); 114 = (Get-Dec $vIbs)
    115 = $ClassTrib; 116 = (Get-Dec $base); 117 = (Get-Dec $AliqCbs); 118 = (Get-Dec $vCbs) }))

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas. Venda ${NumSai}: base IBS/CBS $(Get-Dec $base), IBS $(Get-Dec $vIbs), CBS $(Get-Dec $vCbs)."
