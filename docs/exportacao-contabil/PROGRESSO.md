# Progresso dos testes de importação no sistema contábil (Sacramento ERP)

Atualizado a cada etapa concluída. Quem retomar o trabalho: leia este arquivo, faça a próxima etapa
pendente e marque-a como feita aqui.

## Regras (do usuário; obrigatórias)
- Alterar SOMENTE as empresas de teste 9900 (Presumido, CNPJ 11222333000181) e 9901 (Lucro Real,
  CNPJ 66777888000181). Nunca as empresas reais (1–31, 1001, 1002) nem os modelos (9000, 99xx EXEMPLO,
  9997, 9998).
- Nunca digitar senhas nem o PIN da janela "Conexão Remota" (callingcard.exe). O login é do usuário.
- Não usar o Onvio Messenger. Fechar diálogos com Fechar, Esc ou Cancelar.
- O usuário autorizou seguir todos os testes sem pedir confirmação (06/12/2026).
- Relatório final ao usuário em português.

## Onde estão as coisas
- Pasta: C:\Users\flavi\AppData\Local\Claude-Data\claude_pzs8sxrjxfjjc\scratch-workspaces\991c7b35-7d65-4303-bfe3-076cf9650dfd\b33a3cf2-9793-4fb5-9acb-04593f31607f\scratch-2026-12-05-42d77e
  - levantamento-exportacao-contabil.md (aprendizados numerados, seção 6.1.x), leiaute-com-separador.md (campos)
  - teste-importacao\: geradores gerar-*.ps1, validar-leiaute.ps1 (rodar com -Saida relativo, nesta pasta)
- O sistema contábil lê os arquivos em M:\Users\flavi\Documents (copiar os .txt gerados para C:\Users\flavi\Documents).
- Caminho da importação na Escrita Fiscal: Utilitários → Importação → Importação Padrão → Leiaute com separador
  com Separador → "..." (Atualizar, Nenhum, marcar o arquivo, OK) → Importar → prévia (abas Advertências/Erros)
  → Todos → Gravar. Apuração: Movimentos → Apuração → Processa período (11/2026) → ver dados.

## Etapas
1. [feito] Nota cancelada e devolução de venda na 9900 (aprendizados 41–48, seção 6.1.9).
2. [feito: seção 6.1.10] Devolução no Lucro Real (9901): trocar para a empresa 9901 (Controle → Troca de empresas),
   importar C:\Users\flavi\Documents\teste-devolucao-9901.txt (notas 501–504 com CST 50, 98, 99, 01; ver
   quais o sistema contábil aceita), gravar só uma aceita (preferir 50), apurar 11/2026 e ver se PIS/COFINS reduziram
   (antes: PIS 8,25 diferido, COFINS 38,00). Documentar como seção 6.1.10.
3. [feito: seção 6.1.11] Na 9900: importar C:\Users\flavi\Documents\teste-tomados-9900.txt (gerado por
   gerar-teste-tomados.ps1 -Contabil): entrada 701 de serviço tomado (acumulador 119, CFOP 1933, espécie 39)
   com IRRF/CRF/ISS retido/INSS no 1020, e a nota de serviço 3005 com lançamento contábil 3300 (D 5 Caixa,
   C 24 Receita). Ajustar pelos erros da prévia, gravar, conferir na tela (aba Contabilidade da nota) e
   apurar 11/2026 (ver "IRRF/CRF/ISS/INSS retidos a recolher"). Documentar como 6.1.11.
4. [feito] Atualizar levantamento-exportacao-contabil.md (seção 7, ordem de implementação) e leiaute-com-separador.md.
6. [feito: seção 6.1.12] Entrada cancelada (1000 campo 41 = 02) confirmada.
7. [feito: 6.1.12–6.1.14] Integração contábil, INSS retido em entrada (nota 706) e situação de IBS/CBS e 7xxx.
   (O pendente de IBS/CBS foi resolvido na etapa 9.)
8. [feito: 6.1.15] Opcionais: devolução abatendo PIS no Presumido ("Por produto" + 0115 + nota 505): não abate;
   1081 descartado (opção do acumulador desabilitada). Parâmetros voltaram para "Por nota" e 11/2026 reapurado.
   7xxx: só documentados (6.1.14, item 64), sem módulo de produção/imobiliário para testar.
9. [feito: 6.1.16] IBS/CBS: leiaute oficial (solução 672) transcrito; venda 2101 com IBS 1,18 e CBS 10,58
   importada e apurada corretamente na 9900 (acumulador 200 com 183/184).
10. [feito: 6.1.16 item 75; IBS saldo 2,26, CBS 20,30, conferem] IBS/CBS na compra e no serviço. Arquivo pronto:
    C:\Users\flavi\Documents\teste-ibscbs2-9900.txt (`gerar-teste-ibscbs.ps1 -EntradaServico`): compra 1101
    (acumulador 100, 1030 campos 104–111, IBS 0,82 / CBS 7,38) e NFS-e 3101 (acumulador 300, 3100/3110,
    IBS 1,90 / CBS 17,10). Passos: pôr 183/184 nos acumuladores 100 e 300 (Impostos → Incluir; Gravar → "Yes"),
    importar o arquivo, apurar 11/2026 (~10 min) e conferir IBS/CBS: créditos pelas entradas 0,82 / 7,38 e
    débitos 1,18 + 1,90 = 3,08 (IBS) e 10,58 + 17,10 = 27,68 (CBS).
5. [feito] Relatório final ao usuário (06/12/2026). TODAS AS ETAPAS CONCLUÍDAS: a tarefa agendada pode ser desativada.
