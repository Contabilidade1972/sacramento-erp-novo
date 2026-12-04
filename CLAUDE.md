# Sacramento ERP — instruções para o Claude

## Idioma (regra permanente)
Responda sempre em português do Brasil, em linguagem simples, para um leigo.

## Quem é o usuário
Luciano Sacramento. Não é programador. Responda SEMPRE em português do Brasil, em linguagem simples, sem jargão. Explique o que vai fazer antes de fazer e diga o resultado em poucas linhas. Um passo por vez quando ele precisar fazer algo.

## O projeto
- ERP multiempresa (HTML/CSS/JavaScript puro, arquivos estáticos) hospedado na Vercel; banco no Supabase (projeto ERP_Profissional, produção).
- Repositório: Contabilidade1972/sacramento-erp-novo. Ramo de produção: `main`. Cada commit em outro ramo gera uma prévia na Vercel.
- Empresas (coluna `cliente_id`): 1 = NanoSignals, 2 = SCEII, 3 = Francal/Agenciar. São empresas distintas: NUNCA mencione nome, dado ou o que se faz em uma empresa em mensagem, e-mail ou vídeo destinado a outra.
- Padrões: `erp-core.js` (cabeçalho, empresa, usuário), `erp-print.js` (ERPPrint, padrão único de impressão/relatório), `ajuda-conteudo.js` e `ajuda-base.js` (ajuda), `tutoriais/` (vídeo-aulas).
- Acesso ao banco nas telas: `sb` (cliente Supabase) e `sbFiltro(tabela)`, sempre filtrando por `cliente_id`. Tabelas novas seguem o mesmo padrão de RLS das existentes (tenant_leitura/inserir/atualizar/excluir).

## Fluxo de trabalho (obrigatório)
1. Nunca trabalhe direto em `main`. Crie um ramo (ex.: `ajustes-AAAA-MM-DD`) e faça commits pequenos com mensagem clara em português.
2. Dê push no ramo; a Vercel cria uma prévia. Teste você mesmo (telas e dados) e limpe qualquer dado de teste criado.
3. Só abra Pull Request e faça merge em `main` depois que o Luciano disser claramente "pode publicar".
4. Alterações no banco (SQL): reúna num único pacote, mostre ao Luciano o que muda, aplique primeiro na homologação quando existir e só depois em produção, com o "pode publicar" dele.
5. Depois de publicar, confira a produção e diga o que foi conferido.

## Regras de segurança
- Nunca coloque no código, em commits ou em mensagens: senhas, chaves secretas (service_role), tokens, certificados (.pfx), arquivos .env.
- Não apague nem sobrescreva dados reais das empresas. Dados de teste: crie, use e apague, e avise.
- Não envie e-mails/mensagens a terceiros sem aprovação do Luciano (pode deixar rascunho).
- Mantenha tudo que for ilegal ou arriscado de fora; na dúvida, pergunte.

## Padrões do código
- Relatórios e impressões usam `ERPPrint.imprimir` (cabeçalho com empresa/CNPJ, tabela em largura total, 1 folha). Sem layout próprio por tela.
- Toda tela nova ganha card no módulo, artigo em `ajuda-conteudo.js` e rótulos em `ajuda-base.js`.
- Textos da interface em português do Brasil. Valores em R$ no formato brasileiro.
- Depois de mudar telas, lembre ao Luciano que as vídeo-aulas daquela tela podem precisar ser regravadas.

## Contexto do módulo P&D (feito em dezembro/2026)
Rubricas por projeto, fabricante, CPF/CNPJ opcional, financiador, datas de relatório, cronograma, "Lançar outro em seguida", painel "Execução do Fomento", Fluxo de Caixa de P&D (tabela `aportes_previstos_pd`). Não construir: vínculo de gasto de um projeto a outro (juridicamente não permitido).

## Regras para o navegador (Chrome)
1. Em produção (sacramento-erp-novo.vercel.app) o navegador só olha. Nunca clicar em salvar, excluir, lançar, aprovar, enviar ou emitir, e nunca preencher formulários.
2. Testes que precisem de cliques ou lançamentos só na prévia da Vercel do ramo de teste. Os dados de teste criados devem ser apagados no fim, avisando o Luciano.
3. Nunca digitar senhas. Se for preciso entrar numa prévia, o Luciano digita.
4. Nunca abrir nem citar, em tela ou mensagem, dados de uma empresa ao trabalhar com outra. Antes de mudar de empresa no seletor, avisar o Luciano.
5. Se algo inesperado aparecer, parar e avisar o Luciano.
