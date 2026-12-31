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
1. Por padrão o navegador só olha. Nunca salvar, apagar, lançar, aprovar, importar, conciliar ou enviar nada na produção (sacramento-erp-novo.vercel.app) sem antes perguntar ao Luciano.
2. Para pedir, mostrar ao Luciano, em português simples, exatamente o que será gravado (tela, empresa, valores, campos), e só gravar depois de um "sim" claro dele nesta conversa. Um "sim" vale apenas para aquele pedido, não para os próximos.
3. Antes de gravar, conferir a empresa selecionada e se já não existe um lançamento igual (evitar duplicar).
4. Depois de gravar, conferir o resultado na tela e registrar o que foi feito em `extratos-privados/` ou num arquivo de registro.
5. Testes de mudanças de código do ERP que exijam cliques ou lançamentos: fazer só na prévia da Vercel do ramo de teste, nunca na produção. No fim, apagar os dados de teste criados e avisar o Luciano. (Lançamentos reais do dia a dia na produção seguem as regras 1 a 4: perguntar antes.)
6. Nunca digitar senhas. Se for preciso entrar numa prévia, o Luciano digita.
7. Nunca abrir nem citar, em tela ou mensagem, dados de uma empresa ao trabalhar com outra. Antes de mudar de empresa no seletor, avisar o Luciano.
8. Se algo inesperado aparecer, parar e avisar o Luciano.
