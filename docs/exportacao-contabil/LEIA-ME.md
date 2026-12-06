# Exportação contábil — pacote para implementar no Sacramento ERP

Gerado em 06/12/2026 no PC da Flávia, a partir de testes reais no sistema contábil do escritório (versão 10.6A-11) nas
empresas de teste 9900 (Lucro Presumido) e 9901 (Lucro Real). Todos os registros abaixo foram
importados e apurados com sucesso, salvo onde indicado.

## Conteúdo
- `leiaute-com-separador.md`: especificação campo a campo do "Leiaute com
  Separador", com o **número real de campos** que o importador espera (a ajuda do sistema contábil está
  desatualizada) e os campos oficiais de IBS/CBS.
- `levantamento-exportacao-contabil.md`: aprendizados numerados dos testes (seção 6.1.x) e, na seção 7, a ordem
  de implementação recomendada.
- `scripts\`: geradores de arquivos de teste (`gerar-*.ps1`) e o validador `validar-leiaute.ps1`
  (confere a quantidade de campos por registro, a hierarquia pai/filho e as contas de IBS/CBS).
  Servem de referência executável para o código do ERP e para testes automatizados.
- `exemplos\`: arquivos .txt que o sistema contábil aceitou; use-os como fixtures de teste ("golden files").
- `PROGRESSO.md`: histórico das etapas de teste.

## Ordem de implementação (resumo da seção 7 do levantamento)
1. 0000 + 6000/6100 (lançamentos contábeis).
2. Cadastros 0010/0020/0100/0160/0200/0220 (0115 com 92 campos para PIS/COFINS e cClassTrib).
3. Notas de entrada/saída 1000/2000 com 1020/1030/1500 e 2020/2030/2500.
4. Baixas 5100 (24 campos, subsérie 0)/5200/5300.
5. Serviços 3000 (32)/3020 (11)/3500, com retenções e campos Reinf.
6. Canceladas (2000 campo 37 = 02; 1000 campo 41 = 02) e devoluções (1000 com CST no campo 73).
7. Serviços tomados com retenções (1020 por imposto) e lançamentos 1300/2300/3300.
8. IBS/CBS: 0115 85–88, 1030 104–111, 2030 111–118, 3030 33–40 ou 3100/3110 e 1150/1151.
   O ERP calcula base, alíquota e valor; o sistema contábil não recalcula na importação.

## Regras que o código precisa respeitar
- Separador `|`, datas dd/mm/aaaa, decimais com vírgula.
- Cada linha com o número exato de campos do importador (tabela no início do leiaute);
  campos extras no fim, vazios.
- Arredondamento "meio para cima" (AwayFromZero), como nos scripts.
- Cadastro de **de-para por empresa cliente**: contas, históricos, acumuladores, espécies, impostos, filial.
- Rodar o validador sobre o arquivo antes de entregá-lo ao escritório.

## Limitações do sistema contábil (não são do ERP)
- No Presumido, a devolução de venda não abate PIS/COFINS pela importação: exige ajuste manual.
- O registro 1081 (documento referenciado) é descartado pelo sistema contábil.
- Para IBS/CBS, o escritório precisa incluir os impostos 183/184 nos acumuladores.

## Como continuar no seu PC
1. Copie esta pasta (ou abra-a pelo OneDrive) para dentro do projeto do Sacramento ERP,
   por exemplo em `docs\exportacao-contabil\`.
2. Abra o Claude Code (app desktop, aba Code) **na pasta do projeto do Sacramento ERP**.
3. Peça, por exemplo:

> Leia docs\exportacao-contabil\LEIA-ME.md, leiaute-com-separador.md e a seção 7 de levantamento-exportacao-contabil.md.
> Implemente no Sacramento ERP o exportador "Leiaute com separador", seguindo a ordem
> da seção 7, com o cadastro de de-para por empresa, validação do número de campos por registro e
> testes automatizados que comparem a saída com os arquivos de docs\exportacao-contabil\exemplos.
