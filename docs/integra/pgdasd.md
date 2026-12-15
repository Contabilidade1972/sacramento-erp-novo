# Integra Contador — PGDAS-D (resumo da documentação oficial do Serpro)

Fonte: apicenter.estaleiro.serpro.gov.br/documentacao/api-integra-contador/pt/solucoes/integra-sn/pgdasd/ (consultado em 08/12/2026).

## Serviços (idSistema PGDASD, versaoSistema "1.0")
| idServico | Rota | Para quê | dados |
|---|---|---|---|
| TRANSDECLARACAO11 | Declarar | Entregar a declaração mensal (original ou retificadora). Com `indicadorTransmissao:false` só calcula e devolve os valores devidos, sem transmitir. | ver abaixo |
| GERARDAS12 | Emitir | Gerar o DAS de declaração já transmitida | `{"periodoApuracao":"AAAAMM","dataConsolidacao":"AAAAMMDD"(opcional, futura)}` |
| CONSDECLARACAO13 | Consultar | Declarações do ano ou do PA | `{"anoCalendario":"AAAA"}` ou `{"periodoApuracao":"AAAAMM"}` (só um) |
| CONSULTIMADECREC14 | Consultar | Última declaração e recibo do PA (PDFs base64; MAED se houver) | `{"periodoApuracao":"AAAAMM"}` |
| CONSDECREC15 | Consultar | Declaração/recibo pelo número | `{"numeroDeclaracao":"17 dígitos"}` |
| CONSEXTRATO16 | Consultar | Extrato do DAS | `{"numeroDas":"17 dígitos"}` |
| GERARDASCOBRANCA17 | Emitir | DAS cobrança | `{"periodoApuracao":"AAAAMM"}` |
| GERARDASPROCESSO18 | Emitir | DAS de processo | `{"numeroProcesso":"..."}` |
| GERARDASAVULSO19 | Emitir | DAS avulso | `{"PeriodoApuracao":AAAAMM,"ListaTributos":[{"Codigo","Valor","CodMunicipio","uf"}]}` |

## TRANSDECLARACAO11 — entrada
- `cnpjCompleto` (14), `pa` (AAAAMM número), `indicadorTransmissao` (bool), `indicadorComparacao` (bool), `declaracao`, `valoresParaComparacao` [{codigoTributo, valor}] (obrigatório se houver valor devido e comparação ligada; diferença de 0,01 bloqueia).
- `declaracao`: `tipoDeclaracao` (1 original, 2 retificadora), `receitaPaCompetenciaInterno`, `receitaPaCompetenciaExterno`, `receitaPaCaixaInterno/Externo` (só regime de caixa), `valorFixoIcms`, `valorFixoIss` (null se não houver; zero é recusado), `receitasBrutasAnteriores` [{pa, valorInterno, valorExterno}] (obrigatórias na 1ª declaração para os períodos anteriores à opção), `folhasSalario` [{pa, valor}] (**obrigatório para PA posterior a 10/2026**), `naoOptante`, `estabelecimentos` [{cnpjCompleto, atividades[{idAtividade, valorAtividade, receitasAtividade[{valor, codigoOutroMunicipio, outraUf, isencoes, reducoes, qualificacoesTributarias[{codigoTributo,id}], exigibilidadesSuspensas}]}]}].
- Todos os estabelecimentos vigentes no PA devem ir na lista (sem atividade: não mandar `atividades`).
- Soma de `valorAtividade` = receita do PA (interno + externo). `valorAtividade` > 0.
- Se houve transmissão pela web antes, a do Integra tem de ser retificadora.

## Saída da transmissão
`idDeclaracao`, `dataHoraTransmissao` (AAAAMMDDHHmmSS), `valoresDevidos` [{codigoTributo, valor}], `declaracao` (PDF b64), `recibo` (PDF b64), `notificacaoMaed`, `darf` (MAED), `detalhamentoDarfMaed`.

## GERARDAS12 — saída
`pdf` (b64), `cnpjCompleto`, `detalhamento{periodoApuracao, numeroDocumento, dataVencimento, dataLimiteAcolhimento, valores{principal,multa,juros,total}, observacao1..3, composicao[{periodoApuracao, codigo, denominacao, valores}]}`.

## Dados de domínio
Tributos: 1001 IRPJ, 1002 CSLL, 1004 COFINS, 1005 PIS, 1006 INSS/CPP, 1007 ICMS, 1008 IPI, 1010 ISS.
Qualificação tributária: 1 Imunidade, 3 Lançamento de ofício, 8 Substituição tributária, 9 Tributação monofásica, 10 Antecipação com encerramento, 11 Retenção de ISS.
Isenção/redução: 1 Normal, 2 Cesta básica.

Atividades (idAtividade):
- Revenda de mercadorias (exceto exterior): 1 sem ST/monofásico; 2 com ST/monofásico/antecipação. 3 revenda para o exterior.
- Venda de industrializados (exceto exterior): 4 sem ST; 5 com ST. 6 para o exterior.
- Locação de bens móveis: 7; para o exterior 8.
- Serviços (exceto exterior): 9 escritório contábil com ISS fixo; Fator R: 10 ISS outro município, 11 ISS próprio município, 12 ISS retido; Anexo III sem Fator R: 13/14/15 (mesma ordem); Anexo IV: 16/17/18.
- Construção civil 7.02/7.05: Anexo III 19/20/21; Anexo IV 22/23/24.
- Transporte coletivo municipal: 25/26/27.
- Serviços para o exterior: 28 contábil, 29 Fator R, 30 Anexo III, 31 Anexo IV; construção 32 (III), 33 (IV).
- Transporte intermunicipal/interestadual e comunicação (exceto exterior): 34 transporte sem ST, 35 com ST, 36 comunicação sem ST, 37 com ST; exterior 38 transporte, 39 comunicação.
- IPI + ISS: 40 ISS outro município, 41 próprio, 42 retido; 43 exterior.

## Mensagens importantes
ISN_013 regime de apuração não definido; ISN_014 faltam receitas anteriores; ISN_021 soma das atividades ≠ receita; ISN_029 falta folha (Fator R); ISN_034 transmitida com MAED (multa); ISN_035 valores de comparação diferentes (não transmite).
