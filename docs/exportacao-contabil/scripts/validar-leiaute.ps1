# Valida um arquivo "Leiaute com separador" (registros 0000/6000/6100/6110/6130)
# Uso: powershell -File validar-leiaute.ps1 -Arquivo teste-6000-6100.txt
param([Parameter(Mandatory)][string]$Arquivo)

$enc = [System.Text.Encoding]::GetEncoding('ISO-8859-1')
$bytes = [System.IO.File]::ReadAllBytes((Resolve-Path $Arquivo))
$texto = $enc.GetString($bytes)
$erros = New-Object System.Collections.Generic.List[string]

if ($texto -match "[^\r]\n") { $erros.Add("Quebra de linha deve ser CRLF.") }
$linhas = $texto -split "`r`n" | Where-Object { $_ -ne '' }

$reData = '^\d{2}/\d{2}/\d{4}$'
$reDec2 = '^\d+(,\d{1,2})?$'
$reNum  = '^\d+$'
$lote = $null
$lotes = @()
$contas = @{}
# Nº de campos por registro de notas que o importador 10.6A-11 espera (medido por sondagem em 05/12/2026;
# a ajuda documenta menos: 1000=94, 1020=15, 1030=96, 2000=74, 2020=13, 2030=108)
$qtdNotas = @{ '0010' = 32; '0020' = 33; '0100' = 91; '0115' = 92; '0160' = 3; '1000' = 97; '1020' = 19; '1030' = 119; '1081' = 10; '2081' = 10; '1300' = 9; '2300' = 9; '3300' = 9; '1500' = 14
               '2000' = 77; '2020' = 14; '2030' = 126; '2500' = 22; '3000' = 32; '3020' = 11; '3500' = 21; '5100' = 24; '5200' = 25; '5300' = 25
               '1150' = 5; '1151' = 5; '3100' = 5; '3110' = 5 }   # IBS/CBS da guia IVA (solução 672)
# Grupos de IBS/CBS (cClassTrib, base, alíquota, valor): índice (base 0) do cClassTrib de cada grupo
$gruposIva = @{ '1030' = 103, 107; '2030' = 110, 114; '3030' = 32, 36; '1150' = , 1; '1151' = , 1; '3100' = , 1; '3110' = , 1 }
function Test-GrupoIva($c, [int]$k, [string]$rotulo) {
    $cls = $c[$k]; $b = $c[$k + 1]; $a = $c[$k + 2]; $v = $c[$k + 3]
    if (-not ($cls -or $b -or $a -or $v)) { return }
    if ($cls -notmatch '^\d{6}$') { $erros.Add("${rotulo}: cClassTrib '$cls' deve ter 6 dígitos.") }
    foreach ($x in $b, $a, $v) { if ($x -notmatch $reDec2) { $erros.Add("${rotulo}: base/alíquota/valor '$x' inválido."); return } }
    $calc = [math]::Round((ConvertTo-Dec $b) * (ConvertTo-Dec $a) / 100, 2, [MidpointRounding]::AwayFromZero)
    if ($calc -ne (ConvertTo-Dec $v)) { $erros.Add("${rotulo}: base × alíquota = $calc, informado $v.") }
}
$participantes = @{}; $produtos = @{}; $nota = $null; $notas = @()
function ConvertTo-Dec([string]$s) { [decimal]::Parse(($s -replace ',', '.'), [Globalization.CultureInfo]::InvariantCulture) }

for ($i = 0; $i -lt $linhas.Count; $i++) {
    $n = $i + 1; $l = $linhas[$i]
    if (-not ($l.StartsWith('|') -and $l.EndsWith('|'))) { $erros.Add("Linha ${n}: deve começar e terminar com '|'."); continue }
    $c = $l.Substring(1, $l.Length - 2).Split('|')
    $reg = $c[0]
    if ($i -eq 0 -and $reg -ne '0000') { $erros.Add("Linha 1: o primeiro registro deve ser 0000.") }
    switch ($reg) {
        '0000' {
            if ($c[1] -notmatch '^(\d{11}|\d{14})$') { $erros.Add("Linha ${n}: 0000 campo 2 deve ser CPF (11) ou CNPJ (14) só números.") }
        }
        '6000' {
            if ($c.Count -ne 5) { $erros.Add("Linha ${n}: 6000 deve ter 5 campos (tem $($c.Count)).") }
            if ($c[1] -notin 'D','C','X','V') { $erros.Add("Linha ${n}: 6000 tipo inválido '$($c[1])' (D/C/X/V).") }
            if ($c[2] -and $c[2] -notmatch $reNum) { $erros.Add("Linha ${n}: 6000 código do lançamento padrão deve ser numérico.") }
            $lote = [pscustomobject]@{ Linha = $n; Tipo = $c[1]; Deb = 0; Cred = 0; QDeb = 0; QCred = 0; Partidas = 0 }
            $lotes += $lote
        }
        '6100' {
            if (-not $lote) { $erros.Add("Linha ${n}: 6100 sem 6000 antes."); break }
            if ($c.Count -ne 10) { $erros.Add("Linha ${n}: 6100 deve ter 10 campos (tem $($c.Count)).") }
            if ($c[1] -notmatch $reData) { $erros.Add("Linha ${n}: data '$($c[1])' fora de dd/mm/aaaa.") }
            else { try { [void][datetime]::ParseExact($c[1], 'dd/MM/yyyy', $null) } catch { $erros.Add("Linha ${n}: data inexistente '$($c[1])'.") } }
            foreach ($k in 2, 3) {
                if ($c[$k] -and $c[$k] -notmatch $reNum) { $erros.Add("Linha ${n}: conta (campo $($k+1)) deve ser o código reduzido numérico.") }
                elseif ($c[$k] -and $contas.Count -and $contas[$c[$k]] -eq 'S') { $erros.Add("Linha ${n}: conta $($c[$k]) é sintética; lançar só em analítica.") }
                elseif ($c[$k] -and $contas.Count -and -not $contas.ContainsKey($c[$k])) { $erros.Add("Linha ${n}: conta $($c[$k]) não está nos 0200 do arquivo.") }
            }
            if (-not $c[2] -and -not $c[3]) { $erros.Add("Linha ${n}: informe conta débito e/ou crédito.") }
            if ($c[4] -notmatch $reDec2) { $erros.Add("Linha ${n}: valor '$($c[4])' deve usar vírgula, 2 casas, sem milhar.") }
            if ($c[5] -and $c[5] -notmatch $reNum) { $erros.Add("Linha ${n}: código do histórico deve ser numérico.") }
            if (-not $c[5] -and -not $c[6]) { $erros.Add("Linha ${n}: informe código do histórico ou descrição.") }
            if ($c[8] -and $c[8] -notmatch $reNum) { $erros.Add("Linha ${n}: filial deve ser numérica.") }
            $lote.Partidas++
            if ($c[4] -notmatch $reDec2) { break }
            $v = [decimal]::Parse(($c[4] -replace ',', '.'), [Globalization.CultureInfo]::InvariantCulture)
            if ($c[2]) { $lote.Deb += $v; $lote.QDeb++ }
            if ($c[3]) { $lote.Cred += $v; $lote.QCred++ }
        }
        '0200' {
            if ($c.Count -ne 12) { $erros.Add("Linha ${n}: 0200 deve ter 12 campos (tem $($c.Count)); o importador 10.6A-11 avisa quando tem menos.") }
            if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: 0200 código reduzido deve ser numérico.") }
            if ($c[2] -notmatch '^\d+(\.\d+)*$') { $erros.Add("Linha ${n}: 0200 classificação inválida '$($c[2])'.") }
            if ($c[3] -notin 'A','S') { $erros.Add("Linha ${n}: 0200 tipo deve ser A ou S.") }
            if ($c[5] -notmatch $reData) { $erros.Add("Linha ${n}: 0200 data do cadastro inválida.") }
            if ($c[6] -notin 'A','I') { $erros.Add("Linha ${n}: 0200 situação deve ser A ou I.") }
            $contas[$c[1]] = $c[3]
        }
        '0220' {
            if ($c.Count -ne 3) { $erros.Add("Linha ${n}: 0220 deve ter 3 campos.") }
            if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: 0220 código deve ser numérico.") }
        }
        '6110' { if ($c.Count -ne 4) { $erros.Add("Linha ${n}: 6110 deve ter 4 campos.") } }
        '6130' { if ($c.Count -ne 3) { $erros.Add("Linha ${n}: 6130 deve ter 3 campos.") } }
        { $_ -in $qtdNotas.Keys } {
            if ($c.Count -ne $qtdNotas[$reg]) { $erros.Add("Linha ${n}: $reg deve ter $($qtdNotas[$reg]) campos (tem $($c.Count)).") }
            switch ($reg) {
                { $_ -in '0010','0020' } {
                    if ($c[1] -notmatch '^(\d{11}|\d{14})$') { $erros.Add("Linha ${n}: $reg inscrição deve ser CPF/CNPJ só números.") }
                    else { $participantes[$c[1]] = $reg }
                    if ($c[18] -and $c[18] -notmatch $reData) { $erros.Add("Linha ${n}: $reg data do cadastro inválida.") }
                }
                '0100' {
                    if (-not $c[1] -or $c[1].Length -gt 14) { $erros.Add("Linha ${n}: 0100 código do produto obrigatório, máx. 14.") }
                    else { $produtos[$c[1]] = $true }
                }
                '0115' {
                    if ($i -eq 0 -or $linhas[$i - 1] -notmatch '^\|(0100|0110|0115)\|') { $erros.Add("Linha ${n}: 0115 deve vir logo após o 0100 do produto.") }
                    if ($c[1] -notmatch $reData) { $erros.Add("Linha ${n}: 0115 data da vigência inválida.") }
                    foreach ($k in 6, 7) { if ($c[$k] -and $c[$k] -notmatch '^\d{2}$') { $erros.Add("Linha ${n}: 0115 campo $($k + 1) (CST) deve ter 2 dígitos.") } }
                    if ($c[3] -and $c[3] -notin 'N', 'C', 'S', 'T') { $erros.Add("Linha ${n}: 0115 campo 4 (tipo de contribuição) deve ser N, C, S ou T.") }
                    foreach ($k in 4, 5) { if ($c[$k] -and $c[$k] -notin 'S', 'N') { $erros.Add("Linha ${n}: 0115 campo $($k + 1) deve ser S ou N.") } }
                }
                { $_ -in '1000','2000' } {
                    $ent = $reg -eq '1000'
                    $insc = $c[2]; $acu = if ($ent) { $c[4] } else { $c[3] }; $cfop = if ($ent) { $c[5] } else { $c[4] }
                    $dt = if ($ent) { 10, 11 } else { 11, 12 }; $vc = if ($ent) { $c[12] } else { $c[13] }
                    if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg código da espécie obrigatório e numérico.") }
                    if ($participantes[$insc] -ne $(if ($ent) { '0020' } else { '0010' })) { $erros.Add("Linha ${n}: $reg inscrição $insc sem $(if ($ent) { '0020' } else { '0010' }) no arquivo.") }
                    if ($acu -notmatch $reNum) { $erros.Add("Linha ${n}: $reg código do acumulador obrigatório.") }
                    if ($cfop -notmatch '^\d{4}$' -or ($ent -and $cfop[0] -notin '1','2','3') -or (-not $ent -and $cfop[0] -notin '5','6','7')) { $erros.Add("Linha ${n}: $reg CFOP '$cfop' incompatível com $(if ($ent) { 'entrada' } else { 'saída' }).") }
                    foreach ($k in $dt) { if ($c[$k] -notmatch $reData) { $erros.Add("Linha ${n}: $reg campo $($k+1) deve ser data dd/mm/aaaa.") } }
                    if ($vc -notmatch $reDec2) { $erros.Add("Linha ${n}: $reg valor contábil '$vc' inválido.") }
                    $chave = if ($ent) { $c[53] } else { $c[44] }
                    if ($c[1] -eq '36' -and $chave -notmatch '^\d{44}$') { $erros.Add("Linha ${n}: $reg espécie 36 (NF-e) exige chave de 44 dígitos (o importador rejeita em branco).") }
                    if (-not $ent -and $c[51] -and $c[51] -notmatch '^\d{2}$') { $erros.Add("Linha ${n}: 2000 CST PIS/COFINS deve ter 2 dígitos.") }
                    $nota = [pscustomobject]@{ Linha = $n; Reg = $reg; Valor = $(if ($vc -match $reDec2) { ConvertTo-Dec $vc } else { 0 }); Itens = 0; Parcelas = 0; QParc = 0 }
                    $notas += $nota
                }
                '3000' {
                    if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: 3000 código da espécie obrigatório e numérico.") }
                    if ($participantes[$c[2]] -ne '0010') { $erros.Add("Linha ${n}: 3000 inscrição $($c[2]) sem 0010 no arquivo.") }
                    if ($c[4] -notmatch $reNum) { $erros.Add("Linha ${n}: 3000 código do acumulador obrigatório.") }
                    if ($c[6] -notmatch $reNum) { $erros.Add("Linha ${n}: 3000 número do documento obrigatório e numérico.") }
                    foreach ($k in 9, 10) { if ($c[$k] -notmatch $reData) { $erros.Add("Linha ${n}: 3000 campo $($k+1) deve ser data dd/mm/aaaa.") } }
                    if ($c[11] -notmatch $reDec2) { $erros.Add("Linha ${n}: 3000 valor contábil '$($c[11])' inválido.") }
                    foreach ($k in 14..17) { if ($c[$k] -and $c[$k] -notin 'E', 'P') { $erros.Add("Linha ${n}: 3000 campo $($k+1) (fato gerador) deve ser E ou P.") } }
                    if ($c[1] -eq '46' -and $c[24] -notmatch '^\d{50}$') { $erros.Add("Linha ${n}: 3000 espécie 46 (NFS-e Padrão Nacional) exige chave de 50 dígitos.") }
                    $nota = [pscustomobject]@{ Linha = $n; Reg = $reg; Valor = $(if ($c[11] -match $reDec2) { ConvertTo-Dec $c[11] } else { 0 }); Itens = 0; Parcelas = 0; QParc = 0 }
                    $notas += $nota
                }
                { $_ -in '1020','2020','3020' } {
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg código do imposto obrigatório.") }
                    if ($c[3] -match $reDec2 -and $c[4] -match $reDec2 -and $c[5] -match $reDec2) {
                        $calc = [math]::Round((ConvertTo-Dec $c[3]) * (ConvertTo-Dec $c[4]) / 100, 2)
                        if ($calc -ne (ConvertTo-Dec $c[5])) { $erros.Add("Linha ${n}: $reg imposto $($c[1]): base × alíquota = $calc, informado $($c[5]).") }
                    }
                }
                { $_ -in '1030','2030' } {
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    if (-not $produtos.ContainsKey($c[1])) { $erros.Add("Linha ${n}: $reg produto '$($c[1])' sem 0100 no arquivo.") }
                    if ($c[3] -match $reDec2) { $nota.Itens += ConvertTo-Dec $c[3] } else { $erros.Add("Linha ${n}: $reg valor total inválido.") }
                    foreach ($k in $gruposIva[$reg]) { Test-GrupoIva $c $k "Linha ${n}: $reg IBS/CBS (campo $($k + 1))" }
                }
                { $_ -in '1150','1151','3100','3110' } {
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    $pai = if ($reg -like '1*') { '1000' } else { '3000' }
                    if ($nota.Reg -ne $pai) { $erros.Add("Linha ${n}: $reg deve ser filho do $pai.") }
                    Test-GrupoIva $c 1 "Linha ${n}: $reg"
                }
                { $_ -in '5100','5200','5300' } {
                    if ($c[1] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg código da espécie obrigatório.") }
                    if ($c[4] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg número do documento obrigatório e numérico.") }
                    if ($reg -ne '5300' -and $c[3] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg subsérie vazia não localiza a nota no sistema contábil; informe 0.") }
                    foreach ($k in 5, 6) { if ($c[$k] -notmatch $reData) { $erros.Add("Linha ${n}: $reg campo $($k+1) deve ser data dd/mm/aaaa.") } }
                    $ultValor = if ($reg -eq '5100') { 18 } else { 21 }   # 5100: campos 8–19; 5200/5300: campos 8–22
                    if ($reg -eq '5100' -and $c[19] -and $c[19] -notmatch '^(\d{11}|\d{14})$') { $erros.Add("Linha ${n}: 5100 CNPJ do fornecedor inválido.") }
                    foreach ($k in 7..$ultValor) { if ($c[$k] -and $c[$k] -notmatch $reDec2) { $erros.Add("Linha ${n}: $reg campo $($k+1) valor '$($c[$k])' inválido.") } }
                    if (-not $c[7]) { $erros.Add("Linha ${n}: $reg valor da baixa obrigatório.") }
                }
                { $_ -in '1300','2300','3300' } {
                    # Lançamentos contábeis da nota: data, conta débito, conta crédito, valor, histórico (código/descrição)
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    if ($c[1] -notmatch $reData) { $erros.Add("Linha ${n}: $reg data do lançamento inválida.") }
                    foreach ($k in 2, 3) { if ($c[$k] -and $c[$k] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg conta (campo $($k+1)) deve ser o código reduzido numérico.") } }
                    if (-not $c[2] -and -not $c[3]) { $erros.Add("Linha ${n}: $reg informe conta débito e/ou crédito.") }
                    if ($c[4] -notmatch $reDec2) { $erros.Add("Linha ${n}: $reg valor '$($c[4])' inválido.") }
                    if (-not $c[5] -and -not $c[6]) { $erros.Add("Linha ${n}: $reg informe código do histórico ou descrição.") }
                }
                { $_ -in '1081','2081' } {
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    if ($c[1] -notin '0', '1') { $erros.Add("Linha ${n}: $reg operação deve ser 0 (entrada) ou 1 (saída).") }
                    if ($c[2] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg número do documento referenciado obrigatório.") }
                    if ($c[4] -notmatch $reNum) { $erros.Add("Linha ${n}: $reg modelo deve ser o código da tabela (31 = NF-e 55).") }
                    if ($c[5] -and $c[5] -notmatch $reData) { $erros.Add("Linha ${n}: $reg data de emissão inválida.") }
                    if ($c[4] -eq '31' -and $c[9] -notmatch '^\d{44}$') { $erros.Add("Linha ${n}: $reg NF-e referenciada sem chave de 44 dígitos.") }
                }
                { $_ -in '1500','2500','3500' } {
                    if (-not $nota) { $erros.Add("Linha ${n}: $reg sem nota antes."); break }
                    if ($c[1] -notmatch $reData) { $erros.Add("Linha ${n}: $reg vencimento inválido.") }
                    if ($c[2] -match $reDec2) { $nota.Parcelas += ConvertTo-Dec $c[2]; $nota.QParc++ } else { $erros.Add("Linha ${n}: $reg valor inválido.") }
                    # 3500: o valor (campo 3) é líquido; o sistema contábil soma as retenções da parcela (CRF, IRRF, ISS, INSS,
                    # PIS/COFINS/CSLL/IRPJ da COSIRF, IRRFP, PIS/COFINS/CSLL retidos) para chegar ao bruto.
                    if ($reg -eq '3500') { foreach ($k in 4, 5, 6, 7, 9, 11, 13, 15, 16, 17, 18, 19) { if ($c[$k] -match $reDec2) { $nota.Parcelas += ConvertTo-Dec $c[$k] } } }
                }
            }
        }
        default { $erros.Add("Linha ${n}: registro '$reg' não tratado por este validador.") }
    }
}

foreach ($lt in $lotes) {
    if ($lt.Partidas -eq 0) { $erros.Add("Lote da linha $($lt.Linha): sem 6100.") ; continue }
    if ($lt.Deb -ne $lt.Cred) { $erros.Add("Lote da linha $($lt.Linha): débito $($lt.Deb) ≠ crédito $($lt.Cred).") }
    switch ($lt.Tipo) {
        'X' { if ($lt.Partidas -ne 1) { $erros.Add("Lote X da linha $($lt.Linha): deve ter 1 partida com débito e crédito.") } }
        'D' { if ($lt.QDeb -ne 1) { $erros.Add("Lote D da linha $($lt.Linha): deve ter exatamente 1 débito.") } }
        'C' { if ($lt.QCred -ne 1) { $erros.Add("Lote C da linha $($lt.Linha): deve ter exatamente 1 crédito.") } }
    }
}

foreach ($nt in $notas) {
    if ($nt.Itens -and $nt.Itens -ne $nt.Valor) { $erros.Add("Nota da linha $($nt.Linha): soma dos itens $($nt.Itens) ≠ valor contábil $($nt.Valor).") }
    if ($nt.QParc -and $nt.Parcelas -ne $nt.Valor) { $erros.Add("Nota da linha $($nt.Linha): soma das parcelas $($nt.Parcelas) ≠ valor contábil $($nt.Valor).") }
}

if ($erros.Count) { $erros | ForEach-Object { Write-Output "ERRO: $_" }; exit 1 }
Write-Output "OK: $($linhas.Count) linhas, $($lotes.Count) lotes (débito = crédito), $($notas.Count) notas (itens e parcelas = valor contábil)."

