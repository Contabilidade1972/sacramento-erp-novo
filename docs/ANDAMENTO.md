# Andamento do Sacramento ERP (para retomar em qualquer conversa)

Atualizado em 10/12/2026, 16h.

## Objetivo
O Sacramento ERP deve permitir que uma contabilidade (como a da Flavia, com 25 a 30 clientes) faça TODO o trabalho contábil e fiscal das empresas de todos os segmentos e regimes, com integração direta aos órgãos (Receita, eSocial etc.), sem precisar de outro programa contábil, com o menor custo possível. Parte contábil/fiscal: só a contabilidade lança; as empresas clientes só consultam (contab_pode / contab_modo).

## Feito (ramo bloqueio-config-fiscal, publicação automática agendada)
- Fase 1 — Simples Nacional:
  - erp-simples.js: tabelas e partilha de 2018–2026, 2027–2028 e 2029–2033 (LC 123, LC 155, LC 214/2025, LC 227/2026), teto do ISS, segregação (ST, monofásico, ISS retido, exportação, § 5º-E, IPI+ISS), Fator R, opção pelo regime regular de IBS/CBS, montagem do PGDAS-D. Testes em tests/simples.
  - fiscal_apuracao.html: receitas por atividade, folha FS12, partilha, conferência com a Receita, transmissão, DAS e recibos.
  - api/pgdasd.js + tabela pgdasd_declaracoes (homologação e produção).
  - Procurador: procurações no CPF do contador funcionam (Termo de Autorização assinado com o e-CPF A1; api/_integra.js, quadro "Procurador" em integracao_receita.html; SQL docs/sql/2026-12-08-integra-procurador.sql aplicado nos dois bancos).
- Vídeo-aulas: todas as telas de cliente cobertas; a da apuração do Simples foi regravada.

## Feito em 10/12/2026 (produção)
- Integra Contador funcionando com o e-CNPJ da SCEII e o e-CPF da Flavia como procuradora; o Master usa as credenciais do escritório que atende a empresa.
- DCTFWeb (fiscal_dctfweb.html, api/dctfweb.js): conferir em andamento, DARF em andamento, transmitir assinando com o e-CPF, DARF da entregue, recibo, declaração completa.
- Histórico do Simples (aba Histórico da Receita em fiscal_apuracao.html): lê do PDF das declarações do PGDAS-D as receitas e folhas mês a mês (testado com declaração real; confere com o RBT12), tabela simples_historico.
- Histórico do eSocial (esocial_historico.html, api/esocial-historico.js): download cirúrgico com o e-CPF; S-1299 por mês e eventos por CPF. Limite real: 10 pedidos de download por dia por empresa (lotes de 50). Totalizadores do governo (S-5011/S-5013) não saem pelo ID. Aguardando a Flavia mandar os CPFs dos empregados/sócios para testar a parte por CPF.
- Monitor da Receita (receita_monitor.html, api/receita.js): Caixa Postal (lista sem ciência; abrir dá ciência, com confirmação) e Situação Fiscal (PDF).
- Funções na Vercel: 11 de 12 do plano gratuito (atenção ao criar outra).

## Segurança (10/12/2026, noite)
- Revisão do banco: todas as tabelas com RLS; funções protegidas conferem quem chama (Master exige 2º fator).
- Pacote docs/sql/2026-12-10-seguranca-escrita-contabil.sql: apuracoes_impostos, lancamentos_contabeis e configuracoes_fiscais só gravam com contab_pode (antes a própria empresa gravava direto no banco); esocial_envios, pro_labore e assinaturas_documentos só para logados; funções de gatilho fora da API. Aplicado e testado na homologação.
- Aviso "senha vazada" do Supabase: recurso só do plano pago; fica como está.

## Feito em 10/12/2026 (noite)
- Conexões Bancárias: botão "Ver / imprimir extrato" (produção, PR #92).
- Vídeo-aulas novas (estúdio automático, voz Piper): DCTFWeb, Monitor da Receita, Histórico do eSocial, Relatórios de Performance; regravadas: Conexões Bancárias e P&D 5 (Ativos). Vídeos no sacramento-tutoriais; catálogo e ajuda no ramo aulas-2026-12-10.
- Ativos de P&D: campo opcional "Projeto vinculado" (coluna projeto_id já existia nos dois bancos; antes nenhuma tela preenchia, e o relatório mostrava ativos zerados por projeto). Ramo pd-ativo-projeto.
- eSocial oficial: só depois de a Flavia dizer o mês em que o Sacramento assume (hoje ela envia por outro programa).
- Telas do Master (licenças, clientes, identidade visual) ficam SEM vídeo-aula de propósito: o catálogo é visto por todos os clientes e mostraria ferramentas de administração e o e-mail do Master.
- Agendamento do extrato do Inter (Cron Jobs da Vercel): migrar para Schedules só quando sair do beta.
 de verdade
1. Contratar o Integra Contador na Loja Serpro com um e-CNPJ (o Serpro não aceita e-CPF; serve o da SCEII, só como conta de cobrança).
2. Cadastrar as credenciais em Integração com a Receita e testar.
3. Cadastrar o e-CPF A1 da Flavia no quadro "Procurador" e testar (as procurações ficam como estão, no CPF dela).
4. Os clientes da Flavia precisam estar cadastrados no Sacramento e vinculados à contabilidade.

## Próximo (ordem)
- Fase 2: folha completa e eSocial (envio), DCTFWeb e guia do FGTS pelo Integra/eSocial.
- Fase 3: contabilidade completa (lançamentos automáticos, balancete, balanço, livros, ECD/ECF).
- Fase 4: Lucro Presumido/Real (EFD-Reinf, EFD-Contribuições, IRPJ/CSLL, LALUR) e CBS/IBS de 2027.
- Pendências: códigos da CBS/IBS no PGDAS-D quando a Receita publicar; mudanças do novo PGDAS de 2027 (fim do regime de caixa, DEFIS dentro do PGDAS-D); respostas da Flavia (classTrib, mês de início do eSocial oficial, campos de cadastro, FAP); apagar os vídeos antigos do repositório sacramento-tutoriais depois da publicação; conferir a produção.

## 10/12/2026 (noite) — Lucro Presumido
- Nova tela **Apuração do Lucro Presumido** (`fiscal_presumido.html`, motor `erp-presumido.js`, 6 testes em `tests/presumido`): IRPJ/CSLL trimestral por atividade (Lei 9.249/95), acréscimo de 10% da LC 224/2025 acima de R$ 1,25 mi no trimestre (rateado por atividade; CSLL a partir do 2º tri/2026), adicional de IRPJ acima de R$ 60 mil, retenções, DARFs 2089/2372 com quotas; PIS/Cofins cumulativos mensais (8109/2172) até 12/2026.
- Tabela `lucro_presumido_apuracoes` aplicada na homologação e na produção (PR #98). Tela conferida em produção.
- Pendente: vídeo-aula da tela; próximo passo da Frente 2 é o Lucro Real.

## 11/12/2026 — Retenções federais na NFS-e (produção, PR #103)
- fiscal_nfse_emissao.html + api/_nfse_nacional.js: quadro "Retenções federais" (IR 1,5%/1%, PIS 0,65%, Cofins 3%, CSLL 1%, INSS 11%), grupo tribFed da DPS conforme NT 007 (vRetCSLL = soma PIS+Cofins+CSLL; tpRetPisCofins 0 e 3–9), PIS/Cofins próprio pelo regime (Presumido 0,65/3; Real 1,65/7,6), bloqueio para Simples e tomador PF, dispensa até R$ 10, prévia com valor líquido, DANFSe com as retenções, modelos guardam as retenções, artigo de ajuda.
- XML conferido contra o XSD oficial da produção restrita. Conferido em produção (só prévia, nada emitido): Simples com INSS retido OK; IR bloqueado no Simples OK.
- A prévia da Vercel não tem as variáveis do servidor (SUPABASE_URL): telas abrem, mas as funções /api não rodam lá.
- Pendente: regravar a vídeo-aula fis_nfse_emissao.mp4 com o quadro novo; emitir uma nota de teste com retenções quando houver empresa do Presumido/Real com certificado.
