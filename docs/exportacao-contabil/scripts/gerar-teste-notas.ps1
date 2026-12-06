# Gera arquivos de teste no "Leiaute com separador":
#   modo padrão  -> cadastros + 1 nota de entrada (1000) + 1 nota de saída (2000), cada uma com 2 parcelas
#   -Baixas      -> baixa da 1ª parcela de cada nota (5100 = pagamento, 5200 = recebimento)
#   -LucroReal   -> PIS/COFINS não cumulativos (impostos 17/19, 1,65% e 7,60%): débito na saída (CST 01)
#                   e crédito na entrada (CST 50, base do crédito 01 = bens para revenda)
# Os números de campos seguem o que o importador 10.6A-11 espera (medido por sondagem).
# Uso: powershell -File gerar-teste-notas.ps1 -Saida teste-notas.txt [-NumEnt 1002 -NumSai 2002] [-Baixas]
#      [-Empresa 66777888000181 -LucroReal [-SoProduto]]
# Atenção: o CNPJ da empresa não pode ter a mesma raiz (8 primeiros dígitos) de outra empresa do escritório,
# senão o sistema contábil a trata como filial e apura PIS/COFINS de forma centralizada na matriz.
param([string]$Saida = 'teste-notas.txt', [int]$NumEnt = 1001, [int]$NumSai = 2001, [switch]$Baixas,
    [string]$Empresa = '11222333000181', [switch]$LucroReal, [switch]$SoProduto)

function Get-CnpjDv([string]$base12) {
    $p1 = 5,4,3,2,9,8,7,6,5,4,3,2; $p2 = 6,5,4,3,2,9,8,7,6,5,4,3,2
    $s = 0; for ($i = 0; $i -lt 12; $i++) { $s += [int]"$($base12[$i])" * $p1[$i] }
    $d1 = if (($s % 11) -lt 2) { 0 } else { 11 - ($s % 11) }
    $b13 = "$base12$d1"
    $s = 0; for ($i = 0; $i -lt 13; $i++) { $s += [int]"$($b13[$i])" * $p2[$i] }
    $d2 = if (($s % 11) -lt 2) { 0 } else { 11 - ($s % 11) }
    "$b13$d2"
}

# Chave de acesso NF-e (44 dígitos): cUF + AAMM + CNPJ emitente + modelo + série + nº + tpEmis + cNF + DV (módulo 11)
function Get-ChaveNfe([string]$cuf, [string]$aamm, [string]$cnpj, [int]$serie, [int]$numero) {
    $b = '{0}{1}{2}55{3:000}{4:000000000}1{5:00000000}' -f $cuf, $aamm, $cnpj, $serie, $numero, ($numero * 7 % 100000000)
    $s = 0; $p = 2
    for ($i = $b.Length - 1; $i -ge 0; $i--) { $s += [int]"$($b[$i])" * $p; $p = if ($p -eq 9) { 2 } else { $p + 1 } }
    $dv = 11 - ($s % 11); if ($dv -ge 10) { $dv = 0 }
    "$b$dv"
}

# Monta uma linha com $total campos (o 1º é o registro); $campos = @{ nº do campo = valor }
function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total
    $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}

$empresa    = $Empresa
# PIS/COFINS: Presumido = cumulativo (impostos 4/5, 0,65% e 3,00%); Real = não cumulativo (17/19, 1,65% e 7,60%)
if ($LucroReal) { $impPis = '17'; $impCof = '19'; $aPis = 1.65; $aCof = 7.60 }
else            { $impPis = '4';  $impCof = '5';  $aPis = 0.65; $aCof = 3.00 }
$br = [System.Globalization.CultureInfo]::GetCultureInfo('pt-BR')
function Get-Dec([decimal]$v, [int]$casas = 2) { $v.ToString("F$casas", $br) }
$pisEnt = [math]::Round(1000 * $aPis / 100, 2); $cofEnt = [math]::Round(1000 * $aCof / 100, 2)
$pisSai = [math]::Round(1500 * $aPis / 100, 2); $cofSai = [math]::Round(1500 * $aCof / 100, 2)
$fornecedor = Get-CnpjDv '334445550001'   # CNPJ fictício com DV válido
$cliente    = Get-CnpjDv '445556660001'
$bh         = '3106200'                   # Belo Horizonte (IBGE)

$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $empresa }))

if ($Baixas) {
    # A nota é localizada por espécie + série + subsérie + número + vencimento. Subsérie vazia NÃO acha a nota: usar 0.
    # 5100 tem 24 campos no importador 10.6A-11 (a ajuda lista 23); 5200 tem 25, como na ajuda.
    # Pagamento da 1ª parcela da nota de entrada (contas a pagar)
    $l.Add((New-Linha '5100' 24 @{ 2 = '36'; 3 = '1'; 4 = '0'; 5 = "$NumEnt"; 6 = '20/11/2026'; 7 = '20/11/2026'; 8 = '500,00'
        20 = $fornecedor; 22 = "PAGAMENTO NF $NumEnt PARCELA 1 TESTE SACRAMENTO ERP"; 23 = "$NumEnt-1" }))
    # Recebimento da 1ª parcela da nota de saída (contas a receber): 750,00 de principal + 5,00 de juros
    $l.Add((New-Linha '5200' 25 @{ 2 = '36'; 3 = '1'; 4 = '0'; 5 = "$NumSai"; 6 = '25/11/2026'; 7 = '26/11/2026'; 8 = '750,00'
        9 = '5,00'; 24 = "RECEBIMENTO NF $NumSai PARCELA 1 TESTE SACRAMENTO ERP"; 25 = "$NumSai-1" }))
} else {
    # Cadastros (com "importar somente registros inexistentes", os já gravados são ignorados)
    $l.Add((New-Linha '0020' 33 @{ 2 = $fornecedor; 3 = 'FORNECEDOR TESTE SACRAMENTO ERP LTDA'; 4 = 'FORNECEDOR TESTE'
        5 = 'RUA DOS TESTES'; 6 = '100'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30110000'; 13 = 'ISENTO'
        19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 30 = 'N'; 31 = 'N' }))
    $l.Add((New-Linha '0010' 32 @{ 2 = $cliente; 3 = 'CLIENTE TESTE SACRAMENTO ERP LTDA'; 4 = 'CLIENTE TESTE'
        5 = 'AVENIDA DOS TESTES'; 6 = '200'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30120000'; 13 = 'ISENTO'
        19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 28 = 'N' }))
    $l.Add((New-Linha '0160' 3 @{ 2 = '1'; 3 = 'MERCADORIAS PARA REVENDA' }))
    $l.Add((New-Linha '0100' 91 @{ 2 = 'SACTESTE001'; 3 = 'PRODUTO TESTE SACRAMENTO ERP'; 5 = '84713012'; 9 = '1'; 10 = 'UN'
        11 = 'N'; 12 = 'O'; 16 = 'N'; 18 = '100,000'; 21 = '0'; 22 = '18,00'; 24 = 'M'; 26 = 'N'; 68 = '0'; 75 = '01/11/2026' }))
    if ($LucroReal) {
        # Vigência de PIS/COFINS do produto (0115, filho do 0100). Sem ela, a apuração do não cumulativo
        # avisa "Existe produto sem dados para cálculo de PIS e COFINS" e zera débitos e créditos.
        $l.Add((New-Linha '0115' 92 @{ 2 = '01/11/2026'; 3 = 'PIS COFINS NAO CUMULATIVO'; 4 = 'N'; 5 = 'N'; 6 = 'N'
            7 = '50'; 8 = '01'; 9 = '01'; 12 = 'N'; 13 = 'N'; 14 = 'N'; 15 = 'N'; 20 = 'N'; 23 = '01'; 27 = 'N'; 29 = 'N'
            30 = 'N'; 33 = 'N'; 36 = 'N'; 37 = 'N'; 42 = 'N'; 45 = '00'; 46 = '00'; 48 = '18,00'; 49 = 'N'; 53 = 'M'
            55 = 'N'; 56 = 'N'; 61 = 'N'; 63 = 'N'; 74 = 'N'; 77 = 'N'; 80 = 'N'; 82 = 'N' }))
    }

    # Nº de campos que o importador espera (a ajuda documenta menos):
    # 0115: 92 (ajuda 82) · 1000: 97 (ajuda 94) · 1020: 19 (15) · 1030: 119 (96) · 2000: 77 (74) · 2020: 14 (13) · 2030: 126 (108)

    # Nota de entrada (compra para revenda, acumulador 100, CFOP 1102): 10 un x 100,00 = 1.000,00; ICMS 18%; 2 parcelas
    $l.Add((New-Linha '1000' 97 @{ 2 = '36'; 3 = $fornecedor; 5 = '100'; 6 = '1102'; 8 = "$NumEnt"; 9 = '1'
        11 = '05/11/2026'; 12 = '05/11/2026'; 13 = '1000,00'; 16 = 'C'; 17 = 'T'; 39 = '1000,00'
        54 = (Get-ChaveNfe '31' '2611' $fornecedor 1 $NumEnt) }))
    $l.Add((New-Linha '1020' 19 @{ 2 = '1'; 4 = '1000,00'; 5 = '18,00'; 6 = '180,00'; 11 = '1000,00' }))
    $item = @{ 2 = 'SACTESTE001'; 3 = '10,00'; 4 = '1000,00'; 6 = '1000,00'; 7 = '1'
        8 = '05/11/2026'; 10 = '0'; 11 = '1000,00'; 13 = '1000,00'; 15 = '18,00'; 22 = '180,00'; 27 = '100,000000'
        34 = '1102'; 56 = 'S'; 57 = 'UN'; 60 = '1000,00' }
    if ($LucroReal) {
        # Crédito de PIS/COFINS no item: CST 50 (crédito vinculado a receita tributada), base do crédito 01 (bens para revenda)
        $l.Add((New-Linha '1020' 19 @{ 2 = $impPis; 4 = '1000,00'; 5 = (Get-Dec $aPis); 6 = (Get-Dec $pisEnt); 11 = '1000,00' }))
        $l.Add((New-Linha '1020' 19 @{ 2 = $impCof; 4 = '1000,00'; 5 = (Get-Dec $aCof); 6 = (Get-Dec $cofEnt); 11 = '1000,00' }))
        $item[36] = (Get-Dec $aPis 4); $item[37] = (Get-Dec $pisEnt); $item[38] = (Get-Dec $aCof 4); $item[39] = (Get-Dec $cofEnt)
        $item[41] = '50'; $item[42] = '1000,00'; $item[43] = '50'; $item[44] = '1000,00'; $item[67] = '01'
    }
    $l.Add((New-Linha '1030' 119 $item))
    $l.Add((New-Linha '1500' 14 @{ 2 = '20/11/2026'; 3 = '500,00'; 14 = "$NumEnt-1" }))
    $l.Add((New-Linha '1500' 14 @{ 2 = '20/12/2026'; 3 = '500,00'; 14 = "$NumEnt-2" }))

    # Nota de saída (venda tributada, acumulador 200, CFOP 5102): 4 un x 375,00 = 1.500,00; ICMS 18%, PIS 0,65%, COFINS 3%; 2 parcelas
    $l.Add((New-Linha '2000' 77 @{ 2 = '36'; 3 = $cliente; 4 = '200'; 5 = '5102'; 7 = 'MG'; 9 = "$NumSai"; 10 = '1'
        12 = '10/11/2026'; 13 = '10/11/2026'; 14 = '1500,00'; 17 = $bh; 18 = 'C'; 31 = '1500,00'
        45 = (Get-ChaveNfe '31' '2611' $empresa 1 $NumSai); 52 = '01'; 54 = '1500,00'; 55 = '1500,00'
        56 = (Get-Dec $aPis); 57 = (Get-Dec $aCof); 67 = 'P' }))
    $l.Add((New-Linha '2020' 14 @{ 2 = '1'; 4 = '1500,00'; 5 = '18,00'; 6 = '270,00'; 9 = '1500,00' }))
    $l.Add((New-Linha '2020' 14 @{ 2 = $impPis; 4 = '1500,00'; 5 = (Get-Dec $aPis); 6 = (Get-Dec $pisSai); 9 = '1500,00' }))
    $l.Add((New-Linha '2020' 14 @{ 2 = $impCof; 4 = '1500,00'; 5 = (Get-Dec $aCof); 6 = (Get-Dec $cofSai); 9 = '1500,00' }))
    $l.Add((New-Linha '2030' 126 @{ 2 = 'SACTESTE001'; 3 = '4,00'; 4 = '1500,00'; 6 = '1500,00'; 7 = '1'
        8 = '10/11/2026'; 9 = '0'; 10 = '1500,00'; 12 = '1500,00'; 14 = '18,00'; 23 = '270,00'; 27 = '375,000'
        48 = '1'; 49 = '1500,00'; 50 = (Get-Dec $aPis 4); 51 = (Get-Dec $pisSai); 52 = '1'; 53 = '1500,00'
        54 = (Get-Dec $aCof 4); 55 = (Get-Dec $cofSai); 59 = 'S'; 60 = 'UN'; 62 = '1500,00' }))
    $l.Add((New-Linha '2500' 22 @{ 2 = '25/11/2026'; 3 = '750,00'; 22 = "$NumSai-1" }))
    $l.Add((New-Linha '2500' 22 @{ 2 = '25/12/2026'; 3 = '750,00'; 22 = "$NumSai-2" }))
}

# -SoProduto: só o cadastro do produto (0100 + 0115), para completar um produto já importado
if ($SoProduto) { $l = [System.Collections.Generic.List[string]]($l | Where-Object { $_ -match '^\|(0000|0100|0115)\|' }) }

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas. Fornecedor $fornecedor, cliente $cliente."


