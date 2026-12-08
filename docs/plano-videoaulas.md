# Plano das vídeo-aulas do Sacramento ERP

Meta: toda tela com vídeo-aula narrada (até 3 minutos), gravada na homologação com dados fictícios, e com o artigo da ajuda apontando para a aula.
Situação em 08/12/2026: 83 telas; 14 com vídeo; todas com artigo e na busca (conferido pelo teste `tests/ajuda/cobertura.test.js`).

## Onde ficam os vídeos
Hoje os vídeos ficam dentro do próprio sistema (pasta `tutoriais/`, publicada pela Vercel). Com 80 aulas isso passaria de 600 MB e deixaria cada publicação lenta e pesada.
O Supabase também não serve: o plano gratuito tem 1 GB de arquivos e 5 GB por mês de tráfego, e 50 pessoas assistindo 10 aulas (cerca de 8 MB cada) já gastariam quase todo esse limite, que é o mesmo do banco de dados.

**Decisão: Cloudflare R2.** O plano gratuito tem 10 GB de armazenamento e tráfego gratuito, sem limite de quem assiste.
- O Luciano cria a conta e cadastra o cartão (é só verificação; não há cobrança dentro do gratuito).
- O Claude cria o "bucket" `sacramento-tutoriais` com acesso público de leitura, envia os vídeos e troca o endereço em `tutoriais.html` (constante única `BASE_VIDEOS`).
- Os vídeos saem do repositório; as publicações ficam leves.
- Alternativa reserva, se não quiser cartão: YouTube "não listado" (grátis, mas com marca e sugestões do YouTube).

## Ordem de gravação

### Onda 1: o que o cliente usa toda semana
Portal e busca; Canal com a Contabilidade; Documentos Contábeis; Dados da Empresa; Parceiros; Centros de Custo; Fluxo de Caixa; Extrato Bancário; Transferências; Faturas; Central de Relatórios; Dashboard; Usuários e Permissões; Quem Acessou Minha Empresa (regravar).

### Onda 2: contábil e fiscal
Escrituração Contábil (5 aulas: plano e lançamentos; razão e balancete; DRE e balanço; do Financeiro para a contabilidade; fechamento do mês); Notas Fiscais (XML); Apuração do Simples; Livros Fiscais; Calendário Fiscal; Configurações Fiscais (regravar); Certificados Digitais; Integração com a Receita; Exportação contábil; ECD; Importar pela ECD; Importar planilhas; Sócios; Distribuição de Lucros; eSocial (regravar: envio de testes e sem movimento).

### Onda 3: demais telas
Folha e Pró-labore; Importar funcionários; Extrato Analítico; Fechamento de Caixa; Aprovação de Pagamentos; Conciliação de Cartões; Conexões Bancárias; Contratos Recorrentes; Orçamentos; Produtos e Estoque; CT-e; NFS-e de serviços; Fluxo de Caixa de P&D; Painel de Saldos; Relatórios de Performance; Assinatura Digital; Backup; Jurídico; Trilha de Auditoria; Escritório Contábil (gestão, indicados); telas do Master (licenças, clientes, white-label).

## Regras de cada aula
1. Roteiro escrito a partir do artigo da ajuda da tela (mesmas palavras dos botões).
2. Gravada na homologação, com empresa e dados fictícios; dados de teste apagados no fim.
3. Narração em português simples; legenda com os passos.
4. O artigo da ajuda ganha o link "Assistir à aula".
5. Toda mudança de tela entra na lista de regravação.
