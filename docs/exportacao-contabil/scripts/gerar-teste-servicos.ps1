# Gera um arquivo de teste de notas fiscais de serviço prestado (registro 3000 + 3020 ISS) no
# "Leiaute com separador".
#   Nota 1: espécie 39 (NFS-e municipal), 2.000,00, ISS 5% = 100,00
#   Nota 2: espécie 46 (NFS-e Padrão Nacional, exige chave de 50 dígitos), 1.000,00, ISS 5% = 50,00
# Acumulador 300 (PRESTAÇÃO SERVIÇOS A VISTA) das empresas-modelo: ISS (3) lançado por nota; PIS/COFINS/
# CSLL/IRPJ calculados na apuração.
# Uso: powershell -File gerar-teste-servicos.ps1 [-Saida teste-servicos.txt] [-Empresa 11222333000181]
#      [-Num 3001] [-Campos3000 32] [-Campos3020 11]   (medido no importador; a ajuda lista 30 e 10)
#   -Retencoes -> em vez das notas acima, duas notas no acumulador 303 (ISS RET. A PRAZO, gera parcelas):
#      Nota Num:   10.000,00, retenções na emissão (fato gerador E), todas no 3020: ISS retido (18) 5% = 500,00,
#                  IRRF (16) 1,5% = 150,00, CRF (25) 4,65% = 465,00, INSS retido (26) 11% = 1.100,00; 2 parcelas.
#      Nota Num+1:  4.000,00, CRF e IRRF no pagamento (fato gerador P): valores nas parcelas 3500;
#                  ISS retido 200,00 e INSS 440,00 no 3020; 2 parcelas de 2.000,00 brutos (CRF 93,00 e IRRF 30,00 cada).
#                  O campo 3 do 3500 é o valor LÍQUIDO: o sistema contábil soma as retenções da parcela para achar o bruto.
param([string]$Saida = 'teste-servicos.txt', [string]$Empresa = '11222333000181', [int]$Num = 3001,
    [int]$Campos3000 = 32, [int]$Campos3020 = 11, [int]$Campos3500 = 21, [switch]$Retencoes, [switch]$Baixa)
#   -Baixa -> só o recebimento (5300) da 1ª parcela da nota Num (use -Num 3004): líquido 1.877,00 em 25/11/2026,
#             com PIS 13,00, COFINS 60,00, CSLL 20,00 (= CRF 93,00) e IRRF 30,00 retidos no recebimento.

$cliente = '44555666000181'
$bh      = '3106200'   # Belo Horizonte (IBGE)

function New-Linha([string]$reg, [int]$total, [hashtable]$campos) {
    $v = New-Object string[] $total
    $v[0] = $reg
    foreach ($k in $campos.Keys) { $v[$k - 1] = $campos[$k] }
    '|' + (($v | ForEach-Object { if ($null -eq $_) { '' } else { $_ } }) -join '|') + '|'
}

# Chave de acesso da NFS-e Padrão Nacional (50 dígitos):
# município emissor (7) + ambiente (1) + tipo de inscrição (1: 2=CNPJ) + inscrição (14) + nº da NFS-e (13)
# + ano/mês de emissão AAMM (4) + código numérico (9) + DV módulo 11 (1)
function Get-ChaveNfse([string]$mun, [string]$cnpj, [long]$numero, [string]$aamm) {
    $b = '{0}1{1}{2}{3:0000000000000}{4}{5:000000000}' -f $mun, '2', $cnpj, $numero, $aamm, ($numero * 7 % 1000000000)
    $s = 0; $p = 2
    for ($i = $b.Length - 1; $i -ge 0; $i--) { $s += [int]"$($b[$i])" * $p; $p = if ($p -eq 9) { 2 } else { $p + 1 } }
    $dv = 11 - ($s % 11); if ($dv -ge 10) { $dv = 0 }
    "$b$dv"
}

$l = New-Object System.Collections.Generic.List[string]
$l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))
$l.Add((New-Linha '0010' 32 @{ 2 = $cliente; 3 = 'CLIENTE TESTE SACRAMENTO ERP LTDA'; 4 = 'CLIENTE TESTE'
    5 = 'AVENIDA DOS TESTES'; 6 = '200'; 8 = 'CENTRO'; 9 = $bh; 10 = 'MG'; 12 = '30120000'; 13 = 'ISENTO'
    19 = '01/11/2026'; 22 = 'N'; 23 = '7'; 24 = 'N'; 25 = 'S'; 28 = 'N' }))

if ($Baixa) {
    # 5300 = mesmo leiaute do 5200 (25 campos). A nota é localizada por espécie + série + subsérie + nº + vencimento;
    # a subsérie deve ser igual à da nota: as notas 3000 foram gravadas sem subsérie, então vai vazia (com 0 dá
    # "Não existe a nota para este pagamento"). No 5100/5200 era o contrário: as notas tinham subsérie 0.
    $l = New-Object System.Collections.Generic.List[string]
    $l.Add((New-Linha '0000' 2 @{ 2 = $Empresa }))
    $l.Add((New-Linha '5300' 25 @{ 2 = '39'; 3 = '1'; 5 = "$Num"; 6 = '18/12/2026'; 7 = '25/11/2026'; 8 = '1877,00'
        13 = '13,00'; 14 = '60,00'; 15 = '20,00'; 16 = '30,00'
        24 = "RECEBIMENTO NFS-E $Num PARCELA 1 TESTE SACRAMENTO ERP"; 25 = "$Num-1" }))
    $enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
    [System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
    Write-Output "Gerado $Saida com $($l.Count) linhas. Recebimento da parcela $Num-1."
    return
}

function Add-Imposto([string]$imp, [string]$base, [string]$aliq, [string]$valor, [string]$vc) {
    $l.Add((New-Linha '3020' $Campos3020 @{ 2 = $imp; 4 = $base; 5 = $aliq; 6 = $valor; 9 = $vc }))
}

if ($Retencoes) {
    # Com INSS retido (cessão de mão de obra) o sistema contábil exige, para a EFD-Reinf, o campo 27 (tipo de serviço,
    # tabela 06 da Reinf: 100000001 = limpeza, conservação ou zeladoria) e o 28 (indicativo: 0 = não é obra).
    $reinfServ = '100000001'
    # Nota 1: tudo retido na emissão
    $l.Add((New-Linha '3000' $Campos3000 @{ 2 = '39'; 3 = $cliente; 4 = 'MG'; 5 = '303'; 6 = '1'
        7 = "$Num"; 8 = '1'; 10 = '16/11/2026'; 11 = '16/11/2026'; 12 = '10000,00'
        15 = 'E'; 16 = 'E'; 17 = 'E'; 18 = 'E'; 19 = $bh; 27 = $reinfServ; 28 = '0'; 29 = '10000,00'; 30 = '0,00' }))
    Add-Imposto '18' '10000,00' '5,00'  '500,00'  '10000,00'   # ISS retido
    Add-Imposto '16' '10000,00' '1,50'  '150,00'  '10000,00'   # IRRF
    Add-Imposto '25' '10000,00' '4,65'  '465,00'  '10000,00'   # CRF (PIS 0,65 + COFINS 3 + CSLL 1)
    Add-Imposto '26' '10000,00' '11,00' '1100,00' '10000,00'   # INSS retido
    foreach ($p in @(@{ V = '16/12/2026'; N = 1 }, @{ V = '16/01/2027'; N = 2 })) {
        $l.Add((New-Linha '3500' $Campos3500 @{ 2 = $p.V; 3 = '5000,00'; 21 = "$Num-$($p.N)" }))
    }
    # Nota 2: CRF e IRRF no pagamento -> nas parcelas
    $n2 = $Num + 1
    $l.Add((New-Linha '3000' $Campos3000 @{ 2 = '39'; 3 = $cliente; 4 = 'MG'; 5 = '303'; 6 = '1'
        7 = "$n2"; 8 = '1'; 10 = '18/11/2026'; 11 = '18/11/2026'; 12 = '4000,00'
        15 = 'P'; 16 = 'P'; 17 = 'E'; 18 = 'E'; 19 = $bh; 27 = $reinfServ; 28 = '0'; 29 = '4000,00'; 30 = '0,00' }))
    Add-Imposto '18' '4000,00' '5,00'  '200,00' '4000,00'
    Add-Imposto '26' '4000,00' '11,00' '440,00' '4000,00'
    # CRF e IRRF também no 3020: sem eles a retenção não abate PIS/COFINS na apuração (testado em 06/12/2026)
    Add-Imposto '25' '4000,00' '4,65'  '186,00' '4000,00'
    Add-Imposto '16' '4000,00' '1,50'  '60,00'  '4000,00'
    foreach ($p in @(@{ V = '18/12/2026'; N = 1 }, @{ V = '18/01/2027'; N = 2 })) {
        $l.Add((New-Linha '3500' $Campos3500 @{ 2 = $p.V; 3 = '1877,00'; 4 = '4,65'; 5 = '93,00'; 6 = '30,00'; 21 = "$n2-$($p.N)" }))
    }
    $enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
    [System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
    Write-Output "Gerado $Saida com $($l.Count) linhas. Notas $Num (retencoes na emissao) e $n2 (CRF/IRRF no pagamento)."
    return
}

$notas = @(
    @{ Especie = '39'; Numero = $Num;     Data = '15/11/2026'; Valor = '2000,00'; Iss = '100,00'; Chave = '' },
    @{ Especie = '46'; Numero = $Num + 1; Data = '20/11/2026'; Valor = '1000,00'; Iss = '50,00'
       Chave = (Get-ChaveNfse $bh $Empresa ($Num + 1) '2611') }
)
foreach ($nt in $notas) {
    $l.Add((New-Linha '3000' $Campos3000 @{ 2 = $nt.Especie; 3 = $cliente; 4 = 'MG'; 5 = '300'; 6 = '1'
        7 = "$($nt.Numero)"; 8 = '1'; 10 = $nt.Data; 11 = $nt.Data; 12 = $nt.Valor
        15 = 'E'; 16 = 'E'; 17 = 'E'; 18 = 'E'; 19 = $bh; 25 = $nt.Chave; 29 = $nt.Valor; 30 = '0,00' }))
    $l.Add((New-Linha '3020' $Campos3020 @{ 2 = '3'; 4 = $nt.Valor; 5 = '5,00'; 6 = $nt.Iss; 9 = $nt.Valor }))
}

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
[System.IO.File]::WriteAllText((Join-Path (Get-Location) $Saida), (($l -join "`r`n") + "`r`n"), $enc)
Write-Output "Gerado $Saida com $($l.Count) linhas. Notas $Num (especie 39) e $($Num + 1) (especie 46)."
