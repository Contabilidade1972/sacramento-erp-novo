# Andamento do Sacramento ERP (para retomar em qualquer conversa)

Atualizado em 08/12/2026, 23h.

## Objetivo
O Sacramento ERP deve permitir que uma contabilidade (como a da Flavia, com 25 a 30 clientes) faça TODO o trabalho contábil e fiscal das empresas de todos os segmentos e regimes, com integração direta aos órgãos (Receita, eSocial etc.), sem precisar de outro programa contábil, com o menor custo possível. Parte contábil/fiscal: só a contabilidade lança; as empresas clientes só consultam (contab_pode / contab_modo).

## Feito (ramo bloqueio-config-fiscal, publicação automática agendada)
- Fase 1 — Simples Nacional:
  - erp-simples.js: tabelas e partilha de 2018–2026, 2027–2028 e 2029–2033 (LC 123, LC 155, LC 214/2025, LC 227/2026), teto do ISS, segregação (ST, monofásico, ISS retido, exportação, § 5º-E, IPI+ISS), Fator R, opção pelo regime regular de IBS/CBS, montagem do PGDAS-D. Testes em tests/simples.
  - fiscal_apuracao.html: receitas por atividade, folha FS12, partilha, conferência com a Receita, transmissão, DAS e recibos.
  - api/pgdasd.js + tabela pgdasd_declaracoes (homologação e produção).
  - Procurador: procurações no CPF do contador funcionam (Termo de Autorização assinado com o e-CPF A1; api/_integra.js, quadro "Procurador" em integracao_receita.html; SQL docs/sql/2026-12-08-integra-procurador.sql aplicado nos dois bancos).
- Vídeo-aulas: todas as telas de cliente cobertas; a da apuração do Simples foi regravada.

## Para ligar o PGDAS-D de verdade
1. Contratar o Integra Contador na Loja Serpro com um e-CNPJ (o Serpro não aceita e-CPF; serve o da SCEII, só como conta de cobrança).
2. Cadastrar as credenciais em Integração com a Receita e testar.
3. Cadastrar o e-CPF A1 da Flavia no quadro "Procurador" e testar (as procurações ficam como estão, no CPF dela).
4. Os clientes da Flavia precisam estar cadastrados no Sacramento e vinculados à contabilidade.

## Próximo (ordem)
- Fase 2: folha completa e eSocial (envio), DCTFWeb e guia do FGTS pelo Integra/eSocial.
- Fase 3: contabilidade completa (lançamentos automáticos, balancete, balanço, livros, ECD/ECF).
- Fase 4: Lucro Presumido/Real (EFD-Reinf, EFD-Contribuições, IRPJ/CSLL, LALUR) e CBS/IBS de 2027.
- Pendências: códigos da CBS/IBS no PGDAS-D quando a Receita publicar; mudanças do novo PGDAS de 2027 (fim do regime de caixa, DEFIS dentro do PGDAS-D); respostas da Flavia (classTrib, mês de início do eSocial oficial, campos de cadastro, FAP); apagar os vídeos antigos do repositório sacramento-tutoriais depois da publicação; conferir a produção.
