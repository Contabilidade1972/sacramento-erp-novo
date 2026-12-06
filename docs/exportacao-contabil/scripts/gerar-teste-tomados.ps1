# Gera um arquivo de teste no "Leiaute com separador" com:
#   - serviço TOMADO com retenções (nota de entrada 1000, NFS-e): 5.000,00 de limpeza (cessão de mão de obra),
#     com IRRF 1,5% = 75,00, CRF 4,65% = 232,50, ISS retido 5% = 250,00 e INSS retido 11% = 550,00 no 1020;
#   - opcional -Contabil: uma nota de serviço PRESTADO (3000) com os lançamentos contábeis da nota (3300).
# Uso: powershell -File gerar-teste-tomados.ps1 [-Saida teste-tomados.txt] [-Empresa 11222333000181] [-Num 701]
#      [-Acumulador 119] [-Cfop 1933] [-Especie 39] [-Contabil -NumServ 3005 -ContaDeb 5 -ContaCred 24]
param([string]$Saida = 'teste-tomados.txt', [string]$Empresa = '11222333000181', [int]$Num = 701,
    [string]$Acumulador = '179', [string]$Cfop = '1933', [string]$Especie = '39', [switch]$Contabil,
    [int]$NumServ = 3005, [string]$ContaDeb = '5', [string]$ContaCred = '24', [switch]$SemTomado, [int[]]$CamposNatureza = @(16), [string]$NatIrrf = '15003', [string]$NatCrf = '15003',
    [string[]]$CodigosInss)
# -CodigosInss: uma nota por código (Num, Num+1, ...) com INSS retido 11% (imposto 26) e o código de
# recolhimento no 1020 campo 12; '' = sem código. Exige o imposto 26 no acumulador.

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

$prestador = Get-CnpjDv '556667770001'   # prestador de serviço fictício
$cliente   = '44555666000181'
$bh        = '3106200'
$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))

if (-not $SemTomado) {
    $l.Add((New-Linha '0020' 33 @{ 2 = $prestador; 3 = 'PRESTADOR TESTE SACRAMENTO ERP LTDA'; 4 = 'PRESTADOR TESTE'
        5 = 'RUA DOS SERVICOS'; 6 = '300'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30130000'; 13 = 'ISENTO'
        19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 30 = 'N'; 31 = 'N' }))
    # Acumulador 179 (SERVIÇOS TOMADOS A VISTA COM RETENÇÕES, CFOP 1933/2933): CRF 25, IRRF 16 e ISS retido 18.
    # Não tem INSS (26): com o 26 o sistema contábil avisa "imposto 26 não está relacionado no acumulador" e exige o
    # código de recolhimento do 26. O acumulador 119 (sem retenções) só aceita o 25.
    # IRRF e CRF exigem a natureza de rendimento da EFD-Reinf (aviso "Não foi informado a natureza de rendimento
    # para o imposto"). Ela vai num campo do 1020 que a ajuda não documenta (16 a 19): com vários
    # -CamposNatureza, uma nota por campo (Num, Num+1, ...) para descobrir qual é.
    $nNotas = if ($CodigosInss) { $CodigosInss.Count } else { $CamposNatureza.Count }
    for ($iN = 0; $iN -lt $nNotas; $iN++) {
        $cn = if ($CodigosInss) { $CamposNatureza[0] } else { $CamposNatureza[$iN] }; $nn = $Num + $iN
        $l.Add((New-Linha '1000' 97 @{ 2 = $Especie; 3 = $prestador; 5 = $Acumulador; 6 = $Cfop; 8 = "$nn"; 9 = '1'
            11 = '17/11/2026'; 12 = '17/11/2026'; 13 = '5000,00'; 17 = 'T'; 24 = 'E'; 25 = 'E'; 39 = '5000,00'
            40 = $bh }))
        if ($CodigosInss) {
            # Com INSS retido o sistema contábil exige a classificação Reinf do serviço na própria nota (não usa a do
            # acumulador): campo 92 = tipo de serviço (tabela 06, 100000001 = limpeza), 93 = indicativo de obra (0).
            $c = $l[$l.Count - 1].Split('|'); $c[92] = '100000001'; $c[93] = '0'; $l[$l.Count - 1] = $c -join '|'
        }
        $l.Add((New-Linha '1020' 19 @{ 2 = '16'; 4 = '5000,00'; 5 = '1,50'; 6 = '75,00'; 11 = '5000,00'; $cn = $NatIrrf }))
        $l.Add((New-Linha '1020' 19 @{ 2 = '25'; 4 = '5000,00'; 5 = '4,65'; 6 = '232,50'; 11 = '5000,00'; $cn = $NatCrf }))
        $l.Add((New-Linha '1020' 19 @{ 2 = '18'; 4 = '5000,00'; 5 = '5,00'; 6 = '250,00'; 11 = '5000,00' }))
        if ($CodigosInss) {
            $l.Add((New-Linha '1020' 19 @{ 2 = '26'; 4 = '5000,00'; 5 = '11,00'; 6 = '550,00'; 11 = '5000,00'
                12 = $CodigosInss[$iN] }))
        }
    }
}
if ($Contabil) {
    # Nota de serviço prestado com os lançamentos contábeis próprios (3300 = mesmo leiaute do 1300):
    # data, conta débito, conta crédito (códigos reduzidos do plano da empresa na Contabilidade), valor,
    # código do histórico (vazio) e descrição do histórico.
    $l.Add((New-Linha '0010' 32 @{ 2 = $cliente; 3 = 'CLIENTE TESTE SACRAMENTO ERP LTDA'; 4 = 'CLIENTE TESTE'
        5 = 'AVENIDA DOS TESTES'; 6 = '200'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30120000'; 13 = 'ISENTO'
        19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 28 = 'N' }))
    $l.Add((New-Linha '3000' 32 @{ 2 = '39'; 3 = $cliente; 4 = 'MG'; 5 = '300'; 6 = '1'
        7 = "$NumServ"; 8 = '1'; 10 = '19/11/2026'; 11 = '19/11/2026'; 12 = '1000,00'
        15 = 'E'; 16 = 'E'; 17 = 'E'; 18 = 'E'; 19 = $bh; 29 = '1000,00'; 30 = '0,00' }))
    $l.Add((New-Linha '3020' 11 @{ 2 = '3'; 4 = '1000,00'; 5 = '5,00'; 6 = '50,00'; 9 = '1000,00' }))
    $l.Add((New-Linha '3300' 9 @{ 2 = '19/11/2026'; 3 = $ContaDeb; 4 = $ContaCred; 5 = '1000,00'
        7 = "RECEITA NFS-E $NumServ TESTE SACRAMENTO ERP" }))
}

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas. Prestador $prestador."
