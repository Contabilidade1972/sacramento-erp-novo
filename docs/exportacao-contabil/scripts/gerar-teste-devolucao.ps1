# Gera um arquivo de teste com nota cancelada e devolução de venda no "Leiaute com separador":
#   Nota de saída NumCanc (2000), 300,00, marcada como CANCELADA (campo 37 = 02, mesma tabela de situação do 4800:
#     00 Regular, 01 Extemporâneo, 02 Cancelado, 03 Extemporâneo cancelado, 06 Complementar...)
#   Nota de entrada NumDev (1000), devolução de venda emitida pelo cliente (terceiros): acumulador 112
#     (DEVOLUÇÃO DE VENDA TRIBUTADA A PRAZO), CFOP 1202, 1 un x 375,00, ICMS 18% = 67,50 (crédito),
#     referenciando a nota de venda NumRef (1081) e com 1 parcela (1500).
# Uso: powershell -File gerar-teste-devolucao.ps1 [-Saida teste-devolucao.txt] [-Empresa 11222333000181]
#      [-NumCanc 2010] [-NumDev 501] [-NumRef 2001] [-CampoSituacao 37] [-ValorCanc 300,00]
param([string]$Saida = 'teste-devolucao.txt', [string]$Empresa = '11222333000181', [int]$NumCanc = 2010,
    [int]$NumDev = 501, [int]$NumRef = 2001, [int]$CampoSituacao = 37, [string]$ValorCanc = '300,00', [string[]]$CstEnt = @('01'), [switch]$CancSemImpostos, [switch]$SemCancelada, [switch]$LucroReal)

function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total
    $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}
function Get-ChaveNfe([string]$cuf, [string]$aamm, [string]$cnpj, [int]$serie, [int]$numero) {
    $b = '{0}{1}{2}55{3:000}{4:000000000}1{5:00000000}' -f $cuf, $aamm, $cnpj, $serie, $numero, ($numero * 7 % 100000000)
    $s = 0; $p = 2
    for ($i = $b.Length - 1; $i -ge 0; $i--) { $s += [int]"$($b[$i])" * $p; $p = if ($p -eq 9) { 2 } else { $p + 1 } }
    $dv = 11 - ($s % 11); if ($dv -ge 10) { $dv = 0 }
    "$b$dv"
}

$cliente = '44555666000181'
$bh      = '3106200'
$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))

# Numa entrada o participante é procurado nos FORNECEDORES: sem um 0020 com o CNPJ do cliente, a devolução dá
# "Fornecedor não informado" (e, por tabela, erros de UF/CFOP/chave). Cliente e produto já existem na 9900.
$l.Add((New-Linha '0020' 33 @{ 2 = $cliente; 3 = 'CLIENTE TESTE SACRAMENTO ERP LTDA'; 4 = 'CLIENTE TESTE'
    5 = 'AVENIDA DOS TESTES'; 6 = '200'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30120000'; 13 = 'ISENTO'
    19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 30 = 'N'; 31 = 'N' }))


# -LucroReal: PIS/COFINS não cumulativos (impostos 17/19; 1,65% e 7,60%) na devolução. -SemCancelada: só a devolução.
if ($LucroReal) { $iPis = '17'; $iCof = '19'; $aP = '1,65'; $aC = '7,60'; $vP = '6,19'; $vC = '28,50' }
else            { $iPis = '4';  $iCof = '5';  $aP = '0,65'; $aC = '3,00'; $vP = '2,44'; $vC = '11,25' }

if (-not $SemCancelada) {
    # --- Nota de saída cancelada. O CST PIS/COFINS da nota (52) e as alíquotas (56/57) são exigidos mesmo cancelada:
    # sem o 52, "CST do PIS/COFINS não informado"; com CST 01 no cumulativo, alíquotas 0,65 e 3,00 obrigatórias.
    $l.Add((New-Linha '2000' 77 @{ 2 = '36'; 3 = $cliente; 4 = '200'; 5 = '5102'; 7 = 'MG'; 9 = "$NumCanc"; 10 = '1'
        12 = '12/11/2026'; 13 = '12/11/2026'; 14 = $ValorCanc; 17 = $bh; 18 = 'C'; 31 = $ValorCanc
        $CampoSituacao = '02'; 45 = (Get-ChaveNfe '31' '2611' $Empresa 1 $NumCanc); 52 = '01'; 54 = $ValorCanc
        55 = $ValorCanc; 56 = '0,65'; 57 = '3,00'; 67 = 'P' }))
    # -CancSemImpostos: sem 2020/2030 (o certo). Com eles, o sistema contábil zera o valor contábil da nota cancelada mas
    # mantém a linha de ICMS, e o ICMS dela ENTRA nos débitos da apuração (testado em 06/12/2026: +54,00).
    if (-not $CancSemImpostos) {
        $l.Add((New-Linha '2020' 14 @{ 2 = '1'; 4 = $ValorCanc; 5 = '18,00'; 6 = '54,00'; 9 = $ValorCanc }))
        $l.Add((New-Linha '2020' 14 @{ 2 = '4'; 4 = $ValorCanc; 5 = '0,65'; 6 = '1,95'; 9 = $ValorCanc }))
        $l.Add((New-Linha '2020' 14 @{ 2 = '5'; 4 = $ValorCanc; 5 = '3,00'; 6 = '9,00'; 9 = $ValorCanc }))
        $l.Add((New-Linha '2030' 126 @{ 2 = 'SACTESTE001'; 3 = '1,00'; 4 = $ValorCanc; 6 = $ValorCanc; 7 = '1'
            8 = '12/11/2026'; 9 = '0'; 10 = $ValorCanc; 12 = $ValorCanc; 14 = '18,00'; 23 = '54,00'; 27 = '300,000'
            48 = '1'; 49 = $ValorCanc; 50 = '0,6500'; 51 = '1,95'; 52 = '1'; 53 = $ValorCanc; 54 = '3,0000'; 55 = '9,00'
            59 = 'S'; 60 = 'UN'; 62 = $ValorCanc }))
    }
}

# --- Devolução de venda (entrada emitida pelo cliente); com vários -CstEnt, uma nota por CST (NumDev, NumDev+1...)
for ($iC = 0; $iC -lt $CstEnt.Count; $iC++) {
    $cst = $CstEnt[$iC]; $nd = $NumDev + $iC
    # CST PIS/COFINS da nota (73) e valores (75–78): exigidos quando o acumulador tem PIS/COFINS.
    # No Presumido (9900) o sistema contábil aceitou 01 e 99 e recusou 50, 70 e 98 ("CST do PIS/COFINS inválido").
    $l.Add((New-Linha '1000' 97 @{ 2 = '36'; 3 = $cliente; 5 = '112'; 6 = '1202'; 8 = "$nd"; 9 = '1'
        11 = '14/11/2026'; 12 = '14/11/2026'; 13 = '375,00'; 16 = 'C'; 17 = 'T'; 39 = '375,00'
        54 = (Get-ChaveNfe '31' '2611' $cliente 1 $nd); 73 = $cst; 75 = '375,00'; 76 = '375,00'; 77 = $aP; 78 = $aC }))
    $l.Add((New-Linha '1020' 19 @{ 2 = '1'; 4 = '375,00'; 5 = '18,00'; 6 = '67,50'; 11 = '375,00' }))
    $l.Add((New-Linha '1020' 19 @{ 2 = $iPis; 4 = '375,00'; 5 = $aP; 6 = $vP; 11 = '375,00' }))
    $l.Add((New-Linha '1020' 19 @{ 2 = $iCof; 4 = '375,00'; 5 = $aC; 6 = $vC; 11 = '375,00' }))
    # Item: CST de entrada, base do crédito 12 (devolução de vendas), nº da nota devolvida (68) e CST da nota
    # devolvida (70/71 = 01). Sem 68/70/71: "Nota devolvida não informada, os produtos sem essa informação não
    # serão utilizados para o cálculo de PIS e COFINS".
    $l.Add((New-Linha '1030' 119 @{ 2 = 'SACTESTE001'; 3 = '1,00'; 4 = '375,00'; 6 = '375,00'; 7 = '1'
        8 = '14/11/2026'; 10 = '0'; 11 = '375,00'; 13 = '375,00'; 15 = '18,00'; 22 = '67,50'; 27 = '375,000000'
        34 = '1202'; 36 = ($aP + '00'); 37 = $vP; 38 = ($aC + '00'); 39 = $vC; 41 = $cst; 42 = '375,00'; 43 = $cst
        44 = '375,00'; 56 = 'S'; 57 = 'UN'; 60 = '375,00'; 67 = '12'; 68 = "$NumRef"; 70 = '01'; 71 = '01' }))
    # Documento referenciado: a venda original (saída, NF-e, emissão própria). O acumulador 112 das empresas-modelo
    # não está configurado para documentos referenciados: o sistema contábil avisa e descarta o 1081 (e não aceita parcelas).
    $l.Add((New-Linha '1081' 10 @{ 2 = '1'; 3 = "$NumRef"; 4 = $cliente; 5 = '31'; 6 = '10/11/2026'; 7 = '1'; 8 = '0'; 9 = '0'
        10 = (Get-ChaveNfe '31' '2611' $Empresa 1 $NumRef) }))
}

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas. Devolucao $NumDev ref. $NumRef (CST $($CstEnt -join ','))$(if (-not $SemCancelada) { "; cancelada $NumCanc" })."