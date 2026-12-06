# Leiaute com separador — especificação de campos

Transcrito da ajuda local do módulo de Contabilidade (Ajuda → Conteúdo da ajuda → tópico "Importação com separador",
título "Importação Padrão - Leiaute com separador"), versão 10.6A-11, em 05/12/2026.
Escopo declarado no tópico: dados das notas fiscais de entradas, saídas e serviços (e cadastros).

## Regras gerais
- Separador: caractere `|` (pipe).
- Alfanumérico (Caractere): letras e números.
- **Numérico: só números inteiros.** Ex.: 100,99 → `10099` (corta a vírgula). *(atenção: campos "Decimal" seguem outra regra)*
- **Data:** dd/mm/aaaa.
- **Casas decimais (tipo Decimal):** número com as casas indicadas. Exemplo do manual: Decimal (3) → `150,895`.
- Colunas da especificação: Campo · Nº Campo · Tipo · Casas Decimais · Formato · Valor (fixo) · Comentário.

## ⚠ Número real de campos (medido no importador 10.6A-11, 05/12/2026)
A ajuda está atrasada em relação ao importador. As linhas mais curtas que o esperado recebem a advertência
"tamanho da linha menor que o definido no registro". Campos a mais no fim são ignorados sem aviso. Medido
por sondagem, com a prévia cancelada:

| Registro | Ajuda | Importador espera | Diferença |
|---|---|---|---|
| 0115 | 82 | 92 | +10 |
| 0200 | 11 | 12 | +1 |
| 1000 | 94 | 97 | +3 |
| 1020 | 15 | 19 | +4 |
| 1030 | 96 | 119 | +23 |
| 2000 | 74 | 77 | +3 |
| 2020 | 13 | 14 | +1 |
| 2030 | 108 | 126 | +18 |
| 3000 | 30 | 32 | +2 |
| 3020 | 10 | 11 | +1 |
| 5100 | 23 | 24 | +1 |

Bateram com a ajuda: 0010 (32), 0020 (33), 0100 (91), 0160 (3), 0220 (3), 1500 (14), 2500 (22), 5200 (25),
6000 (5) e 6100 (10). Os campos extras não têm nome documentado; provavelmente são da reforma tributária (IBS/CBS).
Um deles, no 2000, é a "data de Entrega", citada numa advertência. Gerar esses campos vazios no fim da linha.

## IBS/CBS (reforma tributária) — campos oficiais
Fonte: base de soluções do fornecedor do sistema contábil, solução 672 "Leiaute com separador", consultada em
06/12/2026 (em 05/12 estava fora do ar). Confirma os totais medidos acima (0115 = 92, 1030 = 119, 2030 = 126).
Alíquota e base: Decimal com 2 casas (monofásico: alíquotas com 4). Não há campo de CST do IBS/CBS: o sistema contábil
deriva o CST do cClassTrib.

| Registro | Campos | Conteúdo |
|---|---|---|
| 0110 (produto, vigência) | 67–74 | 67 IBS cClassTrib · 68 CBS cClassTrib · 69 IBS usa tabela cClassTrib vinculada ao NCM/NBS (S/N) · 70 idem CBS · 71/72 IBS alíquota ad valorem/ad rem (monofásico) · 73/74 CBS idem |
| 0115 (produto, nova vigência) | 85–92 | 85 IBS cClassTrib · 86 CBS cClassTrib · 87 IBS usa tabela vinculada (S/N) · 88 CBS idem · 89/90 IBS ad valorem/ad rem · 91/92 CBS ad valorem/ad rem. Campos 83/84 = benefícios do ES (S/N) |
| 1030 (item de entrada) | 104–119 | 104 IBS cClassTrib · 105 base · 106 alíquota · 107 valor · 108 CBS cClassTrib · 109 base · 110 alíquota · 111 valor · 112–115 IBS monofásico (base, ad valorem, ad rem, valor) · 116–119 CBS monofásico (idem). Campo 103 = FCV do ICMS monofásico (GO) |
| 2030 (item de saída) | 111–126 | 111 IBS cClassTrib · 112 base · 113 alíquota · 114 valor · 115 CBS cClassTrib · 116 base · 117 alíquota · 118 valor · 119–122 IBS monofásico · 123–126 CBS monofásico |
| 3030 (item de serviço) | 33–40 | 33 IBS cClassTrib · 34 base · 35 alíquota · 36 valor · 37 CBS cClassTrib · 38 base · 39 alíquota · 40 valor |
| 3100 / 3110 (serviço, guia IVA) | 2–5 | 3100 = IBS, 3110 = CBS: 2 cClassTrib · 3 base · 4 alíquota · 5 valor (notas sem itens) |
| 1150 / 1151 (entrada, guia IVA) | 2–5 | 1150 = IBS, 1151 = CBS, mesmos campos do 3100/3110 (CT-e, NFS-e tomada sem itens) |

**Pré-requisitos no sistema contábil** (soluções 12012 e 12245): impostos 183-IBS e 184-CBS nos Parâmetros (vigência
≥ 10/2025); "Faz controle de estoque" marcado (Personaliza → Opções); 183/184 no acumulador (a aba "IVA" só
se habilita depois disso; o padrão é cClassTrib 000001, CST 000, IBS 0,10% e CBS 0,90%). Sem 183/184 no
acumulador a nota recebe "Acumulador não configurado para os impostos IBS e/ou CBS. Os dados não serão
importados". O sistema contábil **não calcula** IBS/CBS na importação: usa os valores do arquivo. Base na fase de
teste: valor do item − desconto + frete + seguro + despesas − ICMS − PIS − COFINS.

**Testado (9900, 06/12/2026, `gerar-teste-ibscbs.ps1`):** venda 2101 (acumulador 200 com 183/184), item de
1.500,00 com 2030 campos 111–118 = cClassTrib 000001, base 1.175,25, IBS 0,10% = 1,18, CBS 0,90% = 10,58, e o
produto com o 0115 campos 85–88 (000001, 000001, N, N). Importou sem advertência de IBS/CBS, e a apuração
de 11/2026 mostrou "Débitos pelas saídas": IBS (183) 1,18 e CBS (184) 10,58, iguais ao arquivo.
Depois (`gerar-teste-ibscbs.ps1 -EntradaServico`, acumuladores 100 e 300 com 183/184): compra 1101 com 1030
campos 104–111 (base 820,00, IBS 0,82, CBS 7,38) e NFS-e 3101 sem itens com 3100/3110 (base 1.900,00, IBS 1,90,
CBS 17,10). Ambas importaram sem advertência. Apuração 11/2026: **IBS** débitos 3,08 (1,18 + 1,90), créditos
pelas entradas 0,82, saldo devedor 2,26; **CBS** débitos 27,68 (10,58 + 17,10), créditos 7,38, saldo 20,30.
Tudo igual ao arquivo. Observação: um acumulador com INSS retido (26), como o 300, só grava depois de
preenchida a classificação SPED → EFD-Reinf (indicativo e tipo de serviço).

**Obrigatórios na prática** (erro na prévia; a ajuda não marca como obrigatórios):
- 1000 campo 54 / 2000 campo 45: chave da NF-e com 44 dígitos quando a espécie é 36 (NF-e);
- 0100 campo 9: grupo do produto (com o 0160 no mesmo arquivo);
- 0100 campo 24: periodicidade do IPI;
- 2000 campos 52 e 54–57: com CST PIS/COFINS 01, informar as bases e as alíquotas 0,65 e 3,00.
- 5100/5200 campo 4: subsérie `0`. Com a subsérie vazia, o sistema contábil responde "Não existe a nota para este
  pagamento". A nota é localizada por espécie, série, subsérie, número e vencimento da parcela.

**Impostos da nota (1020/2020):** só entram na nota os impostos de tipo "Lançado por nota" no cadastro de
Impostos, como o ICMS. Os de tipo "Calculado", como PIS/COFINS/CSLL/IRPJ no Lucro Presumido, saem da
apuração mensal; o 2020 deles não aparece na nota. Na 9900, a apuração de 11/2026 deu PIS 19,50 e COFINS
90,00 sobre R$ 3.000,00 de vendas.

**Lucro Real / PIS-COFINS não cumulativo (empresa 9901, apuração "conforme EFD Contribuições"):**
- **Cada produto precisa de um 0115 (ou 0110) com a vigência de PIS/COFINS.** Sem isso, a apuração avisa
  "Existe produto sem dados para cálculo de PIS e COFINS" e zera os impostos 17 e 19.
- **A data da vigência (0115 campo 2) deve ser ≥ a data de cadastro do produto.** Se não for, dá erro
  "Período de vigência menor que a data de cadastro do produto" e o Gravar fica bloqueado.
- **O 0115 tem 92 campos no importador** (a ajuda lista 82). Medido por sondagem: com 91 campos ainda
  aparece a advertência de tamanho; com 92, não.
- **Mande o 0100/0115 antes das notas.** Uma nota importada antes de o produto ter a vigência não gera
  crédito, mesmo depois de atualizar o produto: é preciso reimportar a nota.
- **Campos do item:**
  - Entrada, 1030: 36–39 alíquotas e valores PIS/COFINS, 41/43 CST (50 = crédito vinculado a receita
    tributada), 42/44 bases, 67 natureza da base do crédito (01 = bens para revenda).
  - Saída, 2030: 48–55 (CST, base, alíquota, valor de PIS e de COFINS).
- **Resultado conferido:** PIS 24,75 − 16,50 = 8,25, diferido por ser menor que R$ 10,00; COFINS
  114,00 − 76,00 = 38,00.
- **⚠ Um CNPJ com a mesma raiz de outra empresa do escritório faz o sistema contábil tratar a empresa como filial.**
  O PIS/COFINS dela passa a ser apurado na matriz.

**Outros comportamentos confirmados nas baixas (5100/5200) e parcelas (1500/2500):**
- As parcelas só são gravadas se o acumulador da nota tiver "Gerar parcelas nas notas" marcado (aba Notas).
  Sem isso, a advertência diz que as parcelas serão ignoradas.
- 5100/5200 campo 8 é o valor principal da parcela, não o total. Os juros (campo 9) entram como um lançamento
  separado do tipo "Juros".
- 5200 campo 23 (segmento): `1` dá "Número do Segmento '1' inválido". Deixar vazio.
- O nº do título na saída (2500 campo 22) só é guardado se o tipo do título (2000 campo 41) for duplicata,
  cheque, promissória ou recibo; senão é descartado. Na entrada (1500 campo 14) foi guardado.

## 0000 – Identificação da empresa
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação do registro | C | Fixo `0000` |
| 2 | Inscrição da empresa | C | CNPJ/CPF/CEI/CAEPF, só números |

## 0010 – Cadastro de cliente
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0010` |
| 2 | Inscrição | C | CNPJ/CPF/CEI/CAEPF do cliente, só números |
| 3 | Razão Social | C | 150 primeiros caracteres |
| 4 | Apelido | C | Nome reduzido, máx. 40 |
| 5 | Endereço | C | |
| 6 | Número do endereço | N | |
| 7 | Complemento | C | |
| 8 | Bairro | C | |
| 9 | Código do município | N | Código estadual, federal ou IBGE/RAIS |
| 10 | UF | C | Exterior = `EX` |
| 11 | Código do País | N | Só se exterior (código do cadastro de países) |
| 12 | CEP | C | |
| 13 | Inscrição Estadual | C | |
| 14 | Inscrição Municipal | C | |
| 15 | Inscrição Suframa | C | |
| 16 | DDD | C | |
| 17 | Telefone | C | |
| 18 | FAX | C | |
| 19 | Data do cadastro | D | dd/mm/aaaa |
| 20 | Conta contábil | N | |
| 21 | Conta contábil fornecedor | N | Conta como fornecedor (devolução de vendas) |
| 22 | Agropecuário | C | S/N |
| 23 | Natureza jurídica | C | 1=Órgão Público Federal, 2=Órgão Público Estadual, 3=Órgão Público Municipal, 4=Empresa Pública Federal, 5=Empresa Pública Estadual, 6=Empresa Pública Municipal, 7=Empresa Privada, 8=Sociedade Cooperativa, 9=Empresa Privada-Fab. máq. veíc. e autopeças |
| 24 | Regime de apuração | C | N=Normal, M=Microempresa, E=EPP, O=Outros, U=Imune do IRPJ (art. 4º §1º IN 1.234/12), I=Isenta do IRPJ (idem) |
| 25 | Contribuinte ICMS | C | S/N |
| 26 | Alíquota ICMS | Decimal | Se contribuinte ICMS = S |
| 27 | Categoria do estabelecimento | C | Só se gera SCANC-CTB: ARM, CNF, CPQ, DIS, FOR, IMP, PRV, REF, TRR, USI, VGL |
| 28 | Interdependência com a empresa | C | S/N |
| 29 | MT – Percentual Carga Média | Decimal(2) | Só empresa de MT |
| 30 | Inscrito no Programa de Aquisição de Alimentos | C | S/N; só se campo 22 = S |
| 31 | Tipo Inscrição | C | 1=CAEPF |
| 32 | Processo administrativo/judicial | C | Nº do processo, até 21 caracteres |

### 0011 – Alteração cadastral de cliente (filho do 0010)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0011` |
| 2 | Data da alteração | D | dd/mm/aaaa |
| 3 | Campo alterado | N | 1=Razão Social, 2=Endereço, 3=Complemento, 4=Número, 5=Bairro, 6=Município, 7=País, 8=Inscrição Estadual, 9=Inscrição Suframa, 10=Inscrição |
| 4 | Valor anterior | C | |
| 5 | Valor posterior | C | |

### 0012 – Cliente – Beneficiário (filho do 0010)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0012` |
| 2 | Nome do beneficiário | C | |
| 3 | CPF do beneficiário | C | só números |
| 4 | Data de nascimento | D | dd/mm/aaaa |

## 0020 – Cadastro de fornecedores
Campos 1–20 iguais ao 0010 (fixo `0020`; 2 Inscrição; 3 Razão Social; 4 Apelido; 5 Endereço; 6 Número; 7 Complemento;
8 Bairro; 9 Cód. município; 10 UF; 11 Cód. País; 12 CEP; 13 IE; 14 IM; 15 Suframa; 16 DDD; 17 Telefone; 18 FAX;
19 Data do cadastro; 20 Conta contábil). Depois:
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 21 | Conta contábil cliente | N | Conta como cliente (devolução) |
| 22 | Agropecuário | C | S/N |
| 23 | Natureza jurídica | C | 1 a 8 (como no 0010, sem o 9) |
| 24 | Regime de apuração | C | N, M, E, O, U, I (como no 0010) |
| 25 | Contribuinte ICMS | C | S/N |
| 26 | Alíquota ICMS | Decimal | |
| 27 | Categoria do estabelecimento | C | SCANC-CTB (como no 0010) |
| 28 | Inscrição Estadual ST | C | |
| 29 | Email | C | |
| 30 | Interdependência com a empresa | C | S/N |
| 31 | Contribuinte da CPRB | C | S/N |
| 32 | Processo administrativo/judicial | C | até 21 caracteres |
| 33 | Tipo Inscrição | C | 1=CAEPF |

### 0021 – Alteração cadastral de fornecedor (filho do 0020)
Igual ao 0011 (fixo `0021`; data; campo alterado 1–10; valor anterior; valor posterior).

### 0022 – Fornecedor – Dependentes (filho do 0020)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0022` |
| 2 | Nome do dependente | C | |
| 3 | Data de nascimento | D | dd/mm/aaaa |
| 4 | Dependente até | N | |

## 0030 – Cadastro de Remetente e Destinatário
Só para notas de transporte: modelo 07 (NF serviço de transporte), 08 (CTRC) e 08B (transporte de cargas avulso).
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0030` |
| 2 | Inscrição CNPJ/CPF/CEI/Outros/CAEPF | C | só números |
| 3 | Razão Social | C | máx. 150 |
| 4 | Endereço | C | |
| 5 | Código do município | C | código IBGE |
| 6 | UF | C | |
| 7 | Inscrição Estadual | C | |
| 8 | Tipo Inscrição | C | 1=CAEPF |

## 0100 – Cadastro de produtos
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `0100` |
| 2 | Código do produto | C | | **máx. 14 caracteres** (é a chave usada nos itens das notas) |
| 3 | Descrição do produto | C | | |
| 4 | Código NBM | C | | |
| 5 | Código NCM | C | | |
| 6 | Código NCM Exterior | N | | |
| 7 | Código de barras | C | | |
| 8 | Código do imposto de importação | N | | |
| 9 | Código do grupo de produtos | N | | conforme registro 0160 |
| 10 | Unidade de medida | C | | |
| 11 | Unidade inventariada diferente da comercializada | C | | S/N |
| 12 | Tipo do produto | C | | A=Arma de fogo, M=Medicamentos, V=Veículos novos, O=Outros |
| 13 | Tipo da arma de fogo | N | | só se A: 0=Uso permitido, 1=Uso restrito |
| 14 | Descrição da arma de fogo | C | | só se A |
| 15 | Tipo de medicamento | N | | só se M: 0=Similar, 1=Genérico, 2=Ético ou marca |
| 16 | Serviço tributado pelo ISSQN | C | | só se O: S/N |
| 17 | Código do chassi do veículo | C | | só se V |
| 18 | Valor unitário | Decimal | 3 | |
| 19 | Quantidade inicial em estoque | Decimal | 5 | |
| 20 | Valor inicial em estoque | Decimal | 3 | |
| 21 | Código da situação tributária do ICMS | N | | tabela CONFAZ |
| 22 | Alíquota do ICMS | Decimal | 2 | |
| 23 | Alíquota do IPI | Decimal | 2 | |
| 24 | Periodicidade do IPI | C | | D=Decendial, M=Mensal |
| 25 | Observação | C | | |
| 26 | Exporta produto para DNF | C | | S/N |
| 27 | Ex TIPI | C | | |
| 28–32 | DNF: código da espécie (N), unidade padrão (N), fator de conversão (Decimal 3), código do produto (N, CFME Anexo I/II), capacidade volumétrica (N) | | | só se exporta DNF |
| 33 | SE/DIC – Código EAN | C | | só empresa de SE que gera DIC |
| 34 | SE/DIC – Código do produto relevante | N | | idem |
| 35 | SCANC – Gerar para o SCANC | C | | S/N |
| 36 | SCANC – Código do produto | N | | |
| 37 | SCANC – Contém gasolina A | C | | S/N |
| 38 | SCANC – Tipo de produto | C | | |
| 39 | GRF-CTB – Gera para o GRF-CTB | C | | S/N |
| 40 | GRF-CTB – Código do produto | N | | |
| 41 | DIEF – Unidade | C | | UN, KG, LT, MT, M2, M3, KW, PR |
| 42 | DIEF – Tipo produto/serviço | N | | 1=Mercadoria, 2=Serviço c/ ICMS, 3=Serviço s/ ICMS |
| 43 | 88ST – Informa registro 88ST do Sintegra | C | | S/N |
| 44 | 88ST – Código do produto na tabela Sefaz | N | | |
| 45 | GO – Informações complementares do IPM da DPI | C | | só empresa de GO que gera inf. complementares do IPM da DPI |
| 46 | GO – Código do produto/serviço do IPM da DPI | N | | idem |
| 47 | GO – Produto relacionado | C | | S/N (posição 3301 a 3307 do Anexo VII do CTE) |
| 48 | AM – Cesta básica | C | | S/N, só AM |
| 49 | AM – Código do produto na DAM | N | | só AM |
| 50 | RS – Produto incluído no campo substituição tributária | C | | só RS |
| 51 | RS – Data de início da ST | D | | dd/mm/aaaa |
| 52 | RS – Produto com preço tabelado | C | | S/N |
| 53 | RS – Valor unitário da ST | Decimal | 2 | |
| 54 | RS – MVA da ST | Decimal | 2 | |
| 55 | RS – Grupo da ST | N | | 001 Autopeças … 049 Artigos de vestuário (tabela de grupos/protocolos ST-RS) |
| 56 | PR – Equipamento de ECF | C | | S/N |
| 57 | MS – Possui incentivo fiscal | N | | S/N |
| 58 | DF – Produto sujeito ao regime especial | N | | 1=Sim, 0=Não |
| 59 | DF – Item padrão regime especial | N | | REA/ICMS (Decreto 29.179/2008) |
| 60 | PE – Tipo do produto | N | | 1=Mercadoria, 2=Matéria-prima, 3=Produto intermediário, 4=Materiais de embalagem, 5=Produtos manufaturados, 6=Produtos em fabricação |
| 61 | SP – Controla ressarcimento Cat 17/99 | C | | S/N |
| 62 | SP – Data do saldo inicial controle Cat 17/99 | D | | |
| 63 | SP – Valor unitário controle Cat 17/99 | Decimal | 3 | |
| 64 | SP – Quantidade controle Cat 17/99 | Decimal | 3 | |
| 65 | SP – Valor final controle Cat 17/99 | Decimal | 2 | |
| 66 | **SPED – Gênero** | N | | tabela de Gênero do SPED; se vazio, usa os 2 primeiros dígitos do NCM |
| 67 | SPED – Código do serviço | N | | se gênero = 00 (Serviço) |
| 68 | **SPED – Tipo do item** | N | | 0=Mercadoria, 1=Matéria-prima, 2=Produto intermediário, 3=Produto em fabricação, 4=Produto acabado, 5=Embalagem, 6=Subproduto, 7=Uso e consumo, 8=Ativo imobilizado, 9=Serviços, 10=Outros insumos, 99=Outros |
| 69 | SPED – Classificação | N | | tabela de classificação do SPED |
| 70 | SPED – Conta contábil estoque em seu poder | N | | |
| 71 | SPED – Conta contábil estoque em poder de terceiros | N | | |
| 72 | SPED – Conta contábil estoque de terceiros em seu poder | N | | |
| 73 | SPED – Tipo de receita | C | | 0=Receita própria, 1=Receita de terceiros |
| 74 | SPED – Energia elétrica / Gás canalizado | N | | |
| 75 | Data do cadastro | D | | dd/mm/aaaa |
| 76 | Produto escriturado no LMC | C | | S/N |
| 77 | Código do combustível conforme tabela do DF | C | | |
| 78 | Código do combustível conforme tabela da ANP | C | | |
| 79 | Produto relacionado nos arts. 7º e 8º da Lei 12.546/2011 | C | | S/N (desoneração da folha / CPRB) |
| 80 | Permitir informar descrição complementar no lançamento das notas | C | | |
| 81 | Código de atividade – INSS Folha | C | | p/ produto relacionado na Lei 12.546/2011 |
| 82 | DACON – Tipo do produto | C | | só SPED PIS/COFINS com crédito/débito por alíquota diferenciada ou por unidade de medida (tabela DACON) |
| 83 | DACON – Crédito presumido atividade agroindustrial | N | | 1=Insumos origem animal, 2=Insumos origem vegetal, 0=Sem informação |
| 84 | Desconsiderar | N | | |
| 85 | SPED – Conta contábil estoque em processo | N | | só se gera Bloco K e tipo do item = em processo/acabado |
| 86 | SPED – Conta contábil estoque – histórico em processo | N | | idem |
| 87 | SPED – Conta contábil estoque acabado | N | | idem |
| 88 | SPED – Conta contábil estoque – histórico acabado | N | | idem |
| 89 | **Código CEST** | N | | tabela CEST |
| 90 | Registro de Exportação (RE) | N | | |
| 91 | Identificador | C | | máx. 60 caracteres |

### 0110 – Produtos – Vigência (PIS/COFINS; filho do 0100)
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `0110` |
| 2 | Descrição da vigência | C | | |
| 3 | CST – Entrada | N | | CST PIS/COFINS |
| 4 | Vínculo do crédito | N | | |
| 5 | Base do crédito | N | | 01 Aquisição p/ revenda; 02 Bens insumo; 03 Serviços insumo; 04 Energia elétrica/térmica; 05 Aluguéis de prédios; 06 Aluguéis máq./equip.; 07 Armazenagem e frete na venda; 08 Arrendamento mercantil; 09 Imobilizado (encargos de depreciação); 10 Imobilizado (valor de aquisição); 11 Amortização de edificações/benfeitorias; 12 Devolução de vendas não cumulativas; 13 Outras operações c/ direito a crédito; 14 Transporte de cargas – subcontratação; 15 Atividade imobiliária – custo incorrido; 16 Atividade imobiliária – custo orçado; 17 Limpeza/conservação – vale-transporte, refeição, fardamento; 18 Estoque de abertura |
| 6 | Aproveitar crédito proporcional somente à receita não cumulativa | C | | |
| 7 | Crédito por alíquota diferenciada – Entradas | C | | S/N |
| 8 | Alíquota do PIS – Entradas | Decimal | 4 | |
| 9 | Alíquota da COFINS – Entradas | Decimal | 4 | |
| 10 | Crédito por unidade de medida – Entradas | C | | S/N |
| 11 | Unidade tributada diferente da inventariada – Entradas | C | | S/N |
| 12 | Unidade tributável – Entradas | C | | |
| 13 | Fator de conversão – Entradas | Decimal | 6 | |
| 14 | Valor de PIS – Entradas | Decimal | 4 | (por unidade) |
| 15 | Valor de COFINS – Entradas | Decimal | 4 | |
| 16 | CST – Saídas | N | | |
| 17 | Tipo de contribuição | C | | N=Não cumulativo, C=Cumulativo, S=Sem incidência |
| 18 | Natureza de receita | N | | (tabelas 4.3.x do SPED Contribuições) |
| 19 | Código de recolhimento PIS – Saída | C | | do cadastro do imposto PIS-ST |
| 20 | Código de recolhimento COFINS – Saída | C | | COFINS-ST |
| 21 | Débito por alíquota diferenciada – Saídas | C | | S/N |
| 22 | Alíquota do PIS – Saídas | Decimal | 4 | |
| 23 | Alíquota da COFINS – Saídas | Decimal | 4 | |
| 24 | Débito por unidade de medida – Saídas | C | | S/N |
| 25 | Unidade tributada diferente da inventariada – Saídas | C | | S/N |
| 26 | Unidade tributável – Saídas | C | | |
| 27 | Fator de conversão – Saídas | Decimal | 6 | |
| 28 | Valor de PIS – Saídas | Decimal | 4 | |
| 29 | Valor de COFINS – Saídas | Decimal | 4 | |
| 30 | Tabela SPED | N | | |
| 31 | Marca/Grupo SPED | N | | |
| 32 | PIS com incidência cumulativa (Lei 12.693/12, art. 6º) | C | | S/N |
| 33 | COFINS com incidência cumulativa (Lei 10.833/03, art. 10) | C | | S/N |
| 34 | **ICMS – CST/CSOSN Entradas** | N | | tabelas CRT/CST e CSOSN |
| 35 | **ICMS – CST/CSOSN Saídas** | N | | idem |
| 36 | ICMS – Alíquota | Decimal | 2 | |
| 37 | IPI – CST Entradas | N | | tabela CST do IPI |
| 38 | IPI – CST Saídas | N | | |
| 39 | IPI – Periodicidade | C | | D/M |
| 40 | IPI – Alíquota | Decimal | 2 | |
| 41 | Simples Nacional – Produto sujeito a tributação de PIS/COFINS com incidência | C | | S/N |
| 42 | Excluir da BC frete, seguro e despesas acessórias na importação | | | S/N |
| 43 | PIS/COFINS – EFD Contribuições – Tabela | N | | |
| 44 | PIS/COFINS – EFD Contribuições – Marca/Grupo | N | | GO: tabela FUNDEPEC |
| 45 | Calcular incentivo PRODEPE (PE) | C | | S/N |
| 46 | Código da apuração | C | | tabela de incentivo PRODEPE |
| 47 | Produto possui percentual de redução na BC | C | | S/N |
| 48 | PIS/COFINS – Percentual de redução na BC | Decimal | 2 | |
| 49 | Simples Nacional – Tipo de tributação PIS/COFINS | N | | 1=Monofásica, 2=Substituição tributária |
| 50 | Código de recolhimento PIS – Entrada | N | | |
| 51 | Código de recolhimento COFINS – Entrada | N | | |
| 52 | Base de cálculo ST | C | | M=MVA %, P=Pauta (valor), A=Maior entre MVA e pauta — só UF SC, RS, DF, PR, RO, RJ, SP, GO, CE |
| 53 | Percentual margem de valor adicionado ST | Decimal | 2 | se 52 = M |
| 54 | Valor unitário ST | Decimal | 2 | se 52 = P |
| 55 | IPI – Código de recolhimento | C | | |
| 56 | RS – Detalhamento Anexo VA/VB | C | | S/N |
| 57 | RS – Código do detalhamento Anexo VA | N | | |
| 58 | RS – Código do detalhamento Anexo VB | N | | |
| 59 | Bebidas frias – Alíquota para Simples Nacional | C | | S/N |
| 60 | Alíquota de PIS – Entradas | Decimal | 4 | |
| 61 | Alíquota de COFINS – Entradas | Decimal | 4 | |
| 62 | RS – Produto incluído no cálculo do ressarcimento/complemento ICMS ST (arts. 25-A a 25-C, Livro III RICMS) | C | | S/N |
| 63 | RS – Percentual da base de cálculo | Decimal | 2 | |
| 64 | RS – Calcular imposto presumido pela tabela PMPF de combustíveis | C | | S/N |

#### 0111 – Vigência – Informações para cálculo ST Saídas (exclusivo MG; filho do 0110)
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `0111` |
| 2 | Utilizar na operação | C | | 0=Todas, 5=Internas, 6=Interestadual |
| 3 | Base de cálculo ST | C | | M / P / A (como acima) |
| 4 | Percentual MVA ST | Decimal | 2 | se M ou A |
| 5 | Valor unitário ST | Decimal | 2 | se P ou A |

### 0115 – Produtos – Alteração e inclusão de vigência (filho do 0100)
> **Testado (9901, Lucro Real):** importado logo após o 0100. A vigência não pode ser anterior à data de
> cadastro do produto. Essa vigência é o que habilita o cálculo de PIS/COFINS no modo EFD Contribuições.
> Linha usada: vigência 01/11/2026; campos 4–6 = N; 7 = 50; 8 = 01; 9 = 01; 23 = 01; 45/46 = 00;
> 48 = 18,00; 53 = M. **O importador espera 92 campos**: os 82 da ajuda e mais 10 sem nome documentado
> (provavelmente da reforma tributária), que devem ser gerados vazios.
> **Testado também na 9900 (Presumido):** campo 4 = `C` (cumulativo) aceito, CST entrada 98 e saída 01.
> A advertência do importador indica que o produto guarda o cClassTrib de IBS e de CBS e a opção "Utiliza a
> tabela de cClassTrib vinculada ao NCM/NBS"; sem eles assume '000001'. Os campos 83–92 são os candidatos,
> mas a ordem não está documentada.

| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0115` |
| 2 | Vigência | D | dd/mm/aaaa |
| 3 | Descrição | C | descrição da vigência |
| 4 | PIS/COFINS – Geral – Tipo de contribuição | C | N=Não cumulativo, C=Cumulativo, S=Sem incidência, T=Substituição tributária |
| 5 | PIS c/ incidência cumulativa (Lei 12.693/12 art. 6º) | C | S/N |
| 6 | COFINS cumulativa (Lei 10.833/03 art. 10) | C | S/N |
| 7 | PIS/COFINS Entradas – CST | N | |
| 8 | PIS/COFINS Entradas – Vínculo de crédito | N | |
| 9 | PIS/COFINS Entradas – Base do crédito | N | 01–18 (mesma tabela do 0110 campo 5) |
| 10 | PIS/COFINS Entradas – Código de recolhimento do PIS | N | |
| 11 | PIS/COFINS Entradas – Código de recolhimento da COFINS | N | |
| 12 | Entradas – Aproveitar crédito proporcional somente à receita não cumulativa | C | S/N |
| 13 | Entradas – Excluir da BC frete, seguro e despesas acessórias na importação | C | S/N |
| 14 | Entradas – Alíq. dif./unidade de medida – Crédito por unidade de medida | C | S/N |
| 15 | … – Unidade tributada diferente da inventariada | C | S/N |
| 16 | … – Unidade tributável | C | |
| 17 | … – Fator de conversão | Decimal(6) | |
| 18 | … – Valor de PIS | Decimal(4) | |
| 19 | … – Valor de COFINS | Decimal(4) | |
| 20 | … – Crédito por alíquota diferenciada | C | S/N |
| 21 | … – Alíquota de PIS | Decimal(4) | |
| 22 | … – Alíquota de COFINS | Decimal(4) | |
| 23 | PIS/COFINS Saídas – Geral – CST | N | |
| 24 | Saídas – Natureza da receita | N | |
| 25 | Saídas – Código de recolhimento do PIS | C | do cadastro PIS-ST |
| 26 | Saídas – Código de recolhimento da COFINS | C | COFINS-ST |
| 27 | Saídas – Produto possui redução na BC | C | S/N |
| 28 | Saídas – Percentual de redução | Decimal(2) | |
| 29 | Saídas – Calcular PIS/COFINS de bebidas frias (art. 30, Decreto 8.442/2015) | C | S/N |
| 30 | Saídas – Alíq. diferenciada – Débito por alíquota diferenciada | C | S/N |
| 31 | … – Alíquota de PIS | Decimal(4) | |
| 32 | … – Alíquota de COFINS | Decimal(4) | |
| 33 | … – Bebidas frias – Alíquota p/ varejista ou consumidor final | C | S/N |
| 34 | … – idem – Alíquota de PIS | Decimal(4) | |
| 35 | … – idem – Alíquota de COFINS | Decimal(4) | |
| 36 | Saídas – Unidade de medida – Débito por unidade de medida | C | S/N |
| 37 | … – Unidade tributada diferente da inventariada | C | S/N |
| 38 | … – Unidade tributável | C | |
| 39 | … – Fator de conversão | Decimal(6) | |
| 40 | … – Valor de PIS | Decimal(4) | |
| 41 | … – Valor de COFINS | Decimal(4) | |
| 42 | EFD Contribuições – Produto com marca comercial – REFRI (bebidas frias) | C | S/N |
| 43 | EFD Contribuições – Tabela | N | |
| 44 | EFD Contribuições – Marca/Grupo | N | |
| 45 | ICMS – Geral – CST/CSOSN Entradas | N | |
| 46 | ICMS – Geral – CST/CSOSN Saídas | N | |
| 47 | ICMS – Geral – Alíquota ICMS – Tabela | N | código da tabela de alíquota interestadual |
| 48 | ICMS – Geral – Alíquota interna | Decimal(2) | |
| 49 | ICMS – Produto cadastrado por gênero/centralizado na matriz sujeito a alíquotas diversas | C | S/N |
| 50 | IPI – Geral – CST Entradas | N | |
| 51 | IPI – Geral – CST Saídas | N | |
| 52 | IPI – Geral – Código de recolhimento | C | |
| 53 | IPI – Geral – Periodicidade | C | D=Decendial, M=Mensal, Q=Quinzenal |
| 54 | IPI – Geral – Alíquota | Decimal(2) | |
| 55 | IPI – Opções – Cálculo por unidade de medida | C | S/N |
| 56 | IPI – Opções – Unidade tributada diferente da inventariada | C | S/N |
| 57 | IPI – Opções – Unidade tributável | C | |
| 58 | IPI – Opções – Fator de conversão | Decimal(6) | |
| 59 | IPI – Opções – Classe de enquadramento | C | |
| 60 | IPI – Opções – Valor do IPI | Decimal(4) | |
| 61 | Simples Nacional – Produto sujeito a tributação PIS/COFINS com incidência | C | S/N |
| 62 | Simples Nacional – tipo dessa incidência | N | 1=Monofásica, 2=Substituição tributária |
| 63 | Situações tributárias (ECF) – Informar situação tributária guia estoque (ECF) | C | S/N |
| 64 | Situações tributárias (ECF) – Situação tributária ECF | C | 1=Tributado ICMS, 2=Isento ICMS, 3=Não incidência ICMS, 4=Desconto ICMS, 6=Cancelamento ICMS, 7=ST ICMS, 8=Tributado ISSQN, 9=Isento ISSQN, 10=Não incidência ISSQN, 14=ST ISSQN |
| 65 | (ECF) – Alíquota ICMS ou ISS | Decimal(2) | só se 64 = Tributado ICMS/ISSQN |
| 66 | Substituição tributária – Base de cálculo ST | C | idem |
| 67 | ST – % margem de valor adicionado | Decimal(2) | M/P/A — UF SC, RS, DF, PR, RO, RJ, SP, GO, CE |
| 68 | ST – Valor unitário | Decimal(2) | mesmas UFs |
| 69 | ST – Código de recolhimento | N | só DF |
| 70 | ST – Produto incluído na ST | C | RS e SP |
| 71 | ST – Data de início da ST | D | RS |
| 72 | ST – Grupo | N | RS: 001–054 (inclui 050 Biscoitos e bolachas, 051 Forros/sancas plásticos, 052 Outros artef. apetrechamento constr. plástico, 053 Carnes e prod. comest. abate aves/suínos, 054 PROT 139/12 Madeiras) |
| 73 | ST – Código do tipo da mercadoria | | desconsiderar campo "produto cadastrado por gênero/centralizado" |
| 74 | RS – Detalhamento Anexo VA/VB | C | S/N |
| 75 | RS – Código do detalhamento Anexo VA | N | |
| 76 | RS – Código do detalhamento Anexo VB | N | |
| 77 | PIS/COFINS Entradas – Bebidas frias – Alíquota p/ Simples Nacional | C | S/N |
| 78 | … – Alíquota de PIS | Decimal(4) | |
| 79 | … – Alíquota de COFINS | Decimal(4) | |
| 80 | RS – Produto incluído no ressarcimento/complemento ICMS ST (arts. 25-A a 25-C) | C | S/N |
| 81 | RS – Percentual da base de cálculo | Decimal(2) | |
| 82 | RS – Calcular imposto presumido pela tabela PMPF de combustíveis | C | S/N |

#### 0116 – Vigência – Informações p/ cálculo ST Saídas (exclusivo MG; filho do 0115)
Igual ao 0111: 1 fixo `0116`; 2 Utilizar na operação (0/5/6); 3 Base de cálculo ST (M/P/A); 4 % MVA Decimal(2); 5 Valor unitário ST Decimal(2).

### 0120 – Produtos – Unidades comercializadas (filho do 0100)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0120` |
| 2 | Sigla da unidade comercializada | C | |
| 3 | Fator de conversão | Decimal(3) | |

### 0130 – Produtos – Composição (filho do 0100; ficha técnica)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0130` |
| 2 | Código do produto (componente) | C | |
| 3 | Quantidade | Decimal(3) | |
| 4 | Sigla da unidade de medida | C | |
| 5 | Percentual de perda | Decimal(2) | |
| 6 | Início da vigência | D | |
| 7 | Fim da vigência | D | |
| 8 | Identificador | C | máx. 60 |

### 0135 – Produtos – Valor unitário (filho do 0100)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0135` |
| 2 | Data | D | |
| 3 | Valor unitário | Decimal(6) | máx. 15 caracteres numéricos, ex. 111.111.111,111111 |

### 0140 – Produtos – Saldo final (filho do 0100)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0140` |
| 2 | Data do saldo | D | |
| 3 | Quantidade final | Decimal(3) | |
| 4 | Valor unitário | Decimal(5) | |
| 5 | Valor final | Decimal(3) | |

### 0145 – Produtos – Saldo final sem alteração no cadastro (independente)
Importado independentemente das opções "Sobrescrever" / "Somente inexistentes".
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0145` |
| 2 | Código do produto | C | |
| 3 | Data do saldo | D | |
| 4 | Quantidade final | Decimal(3) | |
| 5 | Valor unitário | Decimal(5) | |
| 6 | Valor final | Decimal(3) | |
| 7 | Identificador | C | máx. 60 |

### 0150 – Produtos – Unidade de medida
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0150` |
| 2 | Sigla | C | |
| 3 | Descrição | C | |

## 0160 – Grupos de produtos
`|0160|código reduzido (N)|descrição do grupo (C)|`

## 0200 – Contas contábeis (plano de contas)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0200` |
| 2 | Código reduzido | N | |
| 3 | Classificação contábil | C | máscara, ex. 1.1.01.001 |
| 4 | Tipo | C | A=Analítica, S=Sintética |
| 5 | Descrição | C | |
| 6 | Data do cadastro | D | |
| 7 | Situação | C | A=Ativa, I=Inativa |
| 8 | Data de inativação | D | só se inativa |
| 9 | Código relacionamento DLPA | N | |
| 10 | Código relacionamento DOAR | N | |
| 11 | Código relacionamento DRE | N | |
| 12 | *(campo não documentado na ajuda)* | ? | **Confirmado por teste (05/12/2026):** o importador da versão 10.6A-11 espera 12 campos no 0200. Com 11 campos dá aviso de linha menor que o leiaute. Com 12 ou mais, nenhum aviso (o excedente é ignorado). A ajuda da Escrita Fiscal também lista só 11. Gerar vazio. |

### 0250 – Plano de contas referencial (filho do 0200)
`|0250|classificação da conta referencial (C)|identificação do plano: R=Receita Federal, C=Banco Central|`

## 0220 – Históricos contábeis
`|0220|código (N)|descrição (C)|`

## 0230 – Departamento
`|0230|código (N)|descrição (C)|`

## 0240 – Centro de custos
`|0240|código (N)|descrição (C)|código do departamento (N, conforme 0230)|data do cadastro (D)|`

## 0300 – Máquina ECF
`|0300|número de série do equipamento (C)|descrição (C)|tipo (N: 1=ECF-MR, 2=ECF-IF-IN ligado a UAP, 3=Outros)|`

## 0400 – Bens – Antigo patrimônio
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0400` |
| 2 | Descrição do bem | C | |
| 3 | Data de aquisição | D | |
| 4 | Fornecedor | C | |
| 5 | Documento de origem | C | |
| 6 | Conta patrimonial | N | (registro 0410) |
| 7 | Centro de custo | N | |
| 8 | Taxa alternativa | Decimal(2) | |
| 9 | Valor original em moeda | Decimal(2) | |
| 10 | Valor original em índice | Decimal(2) | |
| 11 | Valor avaliado | Decimal(2) | |
| 12 | Correção monetária acumulada | Decimal(2) | |
| 13 | Depreciação acumulada em índice | Decimal(4) | |
| 14 | Histórico | C | |
| 15 | Agregado a | Decimal(0) | código do bem a ser agregado |
| 16–19 | Entradas – valor em moeda (2), valor em índice (4), depreciação em moeda (2), depreciação em índice (4) | Decimal | |
| 20–23 | Saídas – idem | Decimal | |
| 24 | Valor ICMS | Decimal(2) | |
| 25 | Data início da depreciação | D | |
| 26 | Data da baixa | D | |
| 27 | Deprecia bem | C | S/N |
| 28 | Identificador do bem | C | |
| 29 | Calcula crédito de PIS/COFINS | C | S/N |
| 30 | Crédito pró-cargas | C | S/N |
| 31 | Valor aquisição | Decimal(2) | |
| 32 | Calcula crédito PIS/COFINS sobre aquisição | C | S/N |
| 33 | Período de cálculo PIS/COFINS | N | 12, 24 ou 48 |
| 34 | Tipo | C | B=Bem, C=Componente |
| 35 | Classificação | C | I=Bem individual, R=Bem resultante, A=Imobilizado em andamento, C=Imobilizado concluído |
| 36 | Oriundo do ativo circulante | C | S/N |
| 37 | Função | C | |
| 38 | Aproveitar crédito somente no bem resultante | C | S/N |
| 39 | Número do documento fiscal | N | |
| 40 | Série do documento fiscal | C | |
| 41 | Data de emissão do documento fiscal | D | |
| 42 | Modelo do documento fiscal | N | código da espécie na Escrita Fiscal |
| 43 | Chave da NF-e | C | |
| 44 | Fornecedor do documento fiscal | N | |
| 45 | Emitente | C | P=Próprio, T=Terceiros |
| 46 | Sequencial do item no documento | N | |
| 47 | Origem do bem | C | N=Nacional, I=Importado |
| 48 | Tipo do crédito | N | 09=encargos de depreciação, 10=valor de aquisição, 11=amortização edificações/benfeitorias |
| 49 | Espécie | N | 01 Edificações próprias, 02 Edificações de terceiros, 03 Instalações, 04 Máquinas, 05 Equipamentos, 06 Veículos, 99 Outros |
| 50 | Tipo de utilização | N | 1=Produção p/ venda, 2=Prestação de serviços, 3=Locação a terceiros, 9=Outros |
| 51 | Produto | C | código do produto na Escrita Fiscal |

## 0410 – Contas patrimoniais – Antigo patrimônio
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0410` |
| 2 | Código da conta patrimonial | N | |
| 3 | Descrição da conta | C | |
| 4 | Taxa de depreciação | Decimal(2) | |
| 5 | Natureza da conta | C | |
| 6 | Sofre correção monetária | C | S/N |
| 7 | Incorpora correção de outra conta | N | S/N |
| 8 | Conta origem da correção | N | |
| 9 | Grupo contábil | N | (registro 0420) |
| 10–14 | Contas: correção monetária; na contabilidade; correção na depreciação acumulada; depreciação do período; crédito da depreciação | N | |
| 15 | Data do fim da correção | D | |
| 16–19 | Históricos: correção monetária; correção da depreciação acumulada; correção da depreciação do período; depreciação do período | N | |
| 20 | Conta do custo da alienação | N | |
| 21 | Histórico do custo da alienação | N | |
| 22 | Conta caixa da baixa | N | |
| 23 | Conta receita da baixa | N | |
| 24 | Histórico da baixa | N | |
| 25 | Histórico da depreciação acumulada | N | |

## 0420 – Grupos contábeis (patrimônio)
`|0420|código do grupo contábil (N)|`

## 0450 – Bens – Novo patrimônio
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0450` |
| 2 | Identificador do bem | C | |
| 3 | Nome do bem | C | |
| 4 | Data de aquisição | D | |
| 5 | Conta patrimonial | N | |
| 6 | Centro de custos | N | |
| 7 | Histórico | C | |
| 8 | Tipo | C | B=Bem adquirido, E=Bem transferido, C=Componente adquirido, O=Componente transferido |
| 9 | Classificação | C | I/R/A/C (como 0400) |
| 10 | Vinculado a | N | código do bem; obrigatório p/ componente se gera crédito ICMS (CIAP) no SPED |
| 11 | Oriundo do ativo circulante | C | S/N |
| 12 | Função | C | |
| 13 | Calcular crédito de PIS e COFINS | C | S/N |
| 14 | Calcular com base nos encargos de depreciação | C | S/N |
| 15 | Calcular com base no valor de aquisição | C | S/N |
| 16 | Início do cálculo | D | mm/aaaa |
| 17 | Origem do bem | C | N/I |
| 18 | Base de cálculo | Decimal(2) | |
| 19 | Base do crédito | N | 09/10/11 |
| 20 | Espécie | N | 1–6, 99 |
| 21 | Tipo de utilização | N | 1, 2, 3, 9 |
| 22 | Período de cálculo | N | 12, 24, 48 ou 540 (MP 540/11) |
| 23 | CST (PIS/COFINS) | N | 50–56, 60–67, 98, 99 |
| 24 | Vínculo do crédito | C | N=só receitas não cumulativas, C=cumulativas e não cumulativas |
| 25 | Descrição complementar | C | |
| 26 | Possui processo referenciado | C | S/N |
| 27 | Identificação (do processo) | C | |
| 28 | Origem | C | J=Justiça Federal, S=Secex/SRF, O=Outros |
| 29 | Seção judiciária | C | se J |
| 30 | Vara | C | se J |
| 31 | Natureza da ação | N | 1 Processo adm. de consulta, 2 Despacho decisório, 3 ADE, 4 ADI, 5 Decisão DRJ/CARF, 6 Auto de infração, 99 Outros |
| 32 | Data da sentença ou despacho | D | |
| 33 | Descrição do processo | C | se J |
| 34 | Calcular crédito de ICMS (CIAP) | C | S/N |
| 35 | Apropriar crédito somente no bem resultante | C | S/N |
| 36 | Crédito de ICMS pró-cargas | C | S/N, só SC |
| 37 | Apropriação ICMS em 1/42, 1/36, 1/30 ou 1/24 (Dec. 50.756/2013) | C | S/N, só RS |
| 38 | Utilizar crédito de ICMS no mês de início efetivo das atividades | C | S/N, PR e MG |
| 39 | Mês de início efetivo das atividades | D | mm/aaaa |
| 40 | Recolher débito ICMS em 1/48 – importação | C | S/N, só PR |
| 41 | Período de cálculo (ICMS) | N | 12 ou 48, só SC |
| 42 | Valor aquisição | Decimal(2) | |
| 43 | Alíquota ICMS | Decimal(3) | |
| 44 | Valor ICMS | Decimal(2) | |
| 45 | Valor ICMS ST | Decimal(2) | |
| 46 | Valor ICMS diferencial de alíquota | Decimal(2) | |
| 47 | Valor ICMS sobre frete | Decimal(2) | |
| 48 | Valor total do crédito do ICMS | Decimal(2) | |
| 49 | Valor original | Decimal(2) | |
| 50 | Correção monetária acumulada | Decimal(2) | só se aquisição ≤ 31/12/1995 |
| 51 | Valor residual | Decimal(2) | |
| 52 | Base de cálculo da depreciação | Decimal(2) | |
| 53 | Bem depreciável | C | S/N |
| 54 | Depreciar 100% no mês de início – Fiscal | C | S/N |
| 55 | Taxa alternativa – Fiscal | Decimal(4) | |
| 56 | Data início – Fiscal | D | |
| 57 | Informar depreciação acumulada até – Fiscal | C | S/N |
| 58 | Data da depreciação acumulada – Fiscal | D | |
| 59 | Valor da depreciação acumulada – Fiscal | Decimal(2) | |
| 60 | Data início – Societária | D | |
| 61 | Informar depreciação acumulada até – Societária | C | S/N |
| 62 | Data da depreciação acumulada – Societária | D | |
| 63 | Valor da depreciação acumulada – Societária | Decimal(2) | |
| 64 | Taxa inicial – Societária | Decimal(4) | |
| 65–73 | Documento fiscal: número (N), série (C), data de emissão (D), espécie (N, códigos da Escrita Fiscal), chave NF-e (C), fornecedor (N), emitente P/T (C), produto (C), sequencial do item (N) | | |
| 74 | Data transferência | D | |

### 0451 – Lançamentos contábeis do bem (filho do 0450)
`|0451|conta débito (N)|conta crédito (N)|valor (Decimal 2)|código do histórico (N)|descrição do histórico (C)|`

### 0452 – Valores creditados ICMS (filho do 0450)
`|0452|competência (mm/aaaa)|quinzena (N: 1/2, só RS)|valor a creditar (Dec2)|valor já creditado (Dec2)|valor não creditável (Dec2)|`

### 0453 – Valores debitados ICMS (filho do 0450)
`|0453|competência (mm/aaaa)|valor a debitar (Dec2)|`

## 0460 – Contas patrimoniais – Novo patrimônio
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0460` |
| 2 | Código da conta patrimonial | N | |
| 3 | Descrição da conta | C | |
| 4 | Taxa de depreciação fiscal | Decimal(2) | |
| 5 | Natureza da conta | C | D=Devedora, C=Credora |
| 6 | Grupo contábil | N | |
| 7 | Calcular correção monetária até 31/12/1995 | C | S/N |
| 8–31 | Contas e históricos contábeis (N): conta patrimonial; caixa aquisição; hist. aquisição; depreciação acumulada + hist.; depreciação do período + hist.; débito/crédito/hist. ajuste de avaliação patrimonial; débito/crédito/hist. valor não recuperável; caixa baixa; receita da alienação + hist.; custo da alienação + hist.; ICMS a recuperar; hist. provisão; custo ou perda; hist. estorno; código de ajuste crédito ICMS ativo imobilizado; código de ajuste crédito ICMS de períodos anteriores | N | |

## 0500 – Cadastro de empreendimentos imobiliários
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `0500` |
| 2 | Código do empreendimento | N | código na Escrita Fiscal |
| 3 | Nome | C | |
| 4 | Tipo | C | 01 Terreno p/ venda, 02 Loteamento, 03 Lote de desmembramento, 04 Unidade de incorporação, 05 Prédio construído/em construção, 06 Outros |
| 5 | Natureza | C | 02 SCP, 03 Incorporação em condomínio, 04 Outros |
| 6 | Descrição resumida | C | |
| 7 | Data início | D | |
| 8 | Área total (m²) | N | |
| 9 | Área com direito a crédito (m²) | N | |
| 10 | Calcular crédito presumido do custo orçado p/ PIS e COFINS | C | S/N |
| 11 | Não calcular PIS e COFINS p/ receitas de correção monetária | C | S/N |
| 12 | Possui processo referenciado | C | S/N |
| 13 | Identificação do processo | N | |
| 14 | Origem | C | 1=Justiça Federal, 2=Secex/SEF, 9=Outros |
| 15 | Seção judiciária | C | se 1 |
| 16 | Vara | N | |
| 17 | Natureza da ação | N | 01–06, 99 |
| 18 | Data da sentença ou despacho | D | |
| 19 | Descrição do processo | C | se 1 |
| 20–31 | Contas débito/crédito + histórico (N): custo incorrido; custo orçado; receita – contratos de vendas; contratos de vendas – atualização monetária | N | |
| 32–41 | Conta + histórico (N) do recebimento de parcelas: receita; juros; multa; desconto; atualização monetária | N | |
| 42 | Receita bruta do empreendimento diferente do CNAE principal | C | S/N |
| 43 | Lançamentos de SCP | N | código SCP |
| 44–49 | Endereço (C), número (N), bairro (C), complemento (C), código do município (N), CEP (C) | | |
| 50 | Tipo do imóvel | N | 1=Urbano, 2=Rural |
| 51 | Data (competência) | N | MM/AAAA referente ao campo 7 |
| 52 | Descrição | C | padrão "Vigência inicial" |

### 0510 – Empreendimentos – Unidades imobiliárias (filho do 0500)
`|0510|código (N)|descrição resumida (C)|tamanho m² (Decimal)|complemento endereço (C)|`

### 0520 – Empreendimentos – Impostos debitados (filho do 0500)
`|0520|código do imposto (N: 04 PIS, 05 COFINS, 06 CSLL, 17 PIS não cumulativo, 19 COFINS não cumulativa)|percentual BC (Decimal)|alíquota (Decimal)|`

### 0530 – Empreendimentos – Impostos creditados (filho do 0500)
Mesmo leiaute do 0520 (fixo `0530`).

---
# MOVIMENTOS FISCAIS

## 1000 – Notas fiscais de entrada
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `1000` |
| 2 | Código da espécie | N | | espécie/modelo do documento na Escrita Fiscal |
| 3 | Inscrição do fornecedor | C | | CNPJ, CPF, CEI, Outros ou CAEPF (vincula ao 0020) |
| 4 | Código de exclusão da DIEF | N | | |
| 5 | **Código do acumulador** | N | | acumulador da Escrita Fiscal (define impostos/contabilização) |
| 6 | CFOP | N | | |
| 7 | Seguimento | N | | |
| 8 | Número do documento | N | | |
| 9 | Série | C | | |
| 10 | Número do documento final | N | | |
| 11 | Data da entrada | D | | |
| 12 | Data de emissão | D | | |
| 13 | Valor contábil | Decimal | 2 | |
| 14 | Valor da exclusão da DIEF | Decimal | 2 | |
| 15 | Observação | C | | |
| 16 | Modalidade do frete | C | | C=CIF, F=FOB |
| 17 | Emitente da nota fiscal | C | | P=Próprio, T=Terceiros |
| 18 | CFOP estendido/detalhamento | N | | só SE |
| 19 | Código da transferência de crédito | N | | só RS |
| 20 | Código do recolhimento do ISS retido | C | | |
| 21 | Código do recolhimento do IRRF | C | | |
| 22 | Código da observação | N | | |
| 23 | Data do visto notas de transf. crédito ICMS | D | | só MG |
| 24 | Fato gerador da CRF | C | | E=Emissão, P=Pagamento |
| 25 | Fato gerador do IRRF | C | | E=Emissão, P=Pagamento |
| 26 | Valor do frete | Decimal | 2 | |
| 27 | Valor do seguro | Decimal | 2 | |
| 28 | Valor das despesas | Decimal | 2 | |
| 29 | Valor do PIS | Decimal | 2 | |
| 30 | Código do tipo de antecipação tributária | N | | |
| 31 | Valor da COFINS | Decimal | 2 | |
| 32 | Valor calculado DARE da nota | Decimal | 2 | só SE |
| 33 | Alíquota do valor DARE | Decimal | 2 | só SE |
| 34 | Valor da BC do ICMS ST | N | | 0=Inf. complementares, 1=Quadro cálculo do imposto, 2=Apurado pelo informante |
| 35 | Entradas cuja saída é isenta | Decimal | 2 | só MG |
| 36 | Outras entradas isentas | Decimal | 2 | só MG |
| 37 | Valor transporte incluído na base | Decimal | 2 | só MG |
| 38 | Código de ressarcimento | N | | |
| 39 | Valor dos produtos | Decimal | 2 | |
| 40 | Município de origem | N | | (tag cMunIni) |
| 41 | Código do modelo do documento fiscal | N | | na prática é a situação do documento, como o 2000 campo 37: 02 = cancelado (confirmado na 9900, nota 1010, 06/12/2026) |
| 42 | Código da situação tributária | N | | |
| 43 | Subsérie | N | | |
| 44 | Inscrição estadual do fornecedor | C | | |
| 45 | Inscrição municipal do fornecedor | C | | |
| 46 | Código da operação e prestação | C | | |
| 47 | Valor a ser deduzido da receita tributável | Decimal | 2 | |
| 48 | Competência | D | | |
| 49 | Operação | N | | só PA |
| 50 | Número do parecer fiscal | C | | |
| 51 | Data do parecer fiscal | D | | |
| 52 | Número da declaração de importação | C | | |
| 53 | Possui benefício fiscal | C | | S/N |
| 54 | **Chave da NF-e** | C | | 44 dígitos |
| 55 | Código de recolhimento do FETHAB | C | | (MT) |
| 56 | Responsável pelo recolhimento do FETHAB | C | | E=Empresa, C=Cliente |
| 57 | CFOP documento fiscal | N | | CFOP do emitente |
| 58 | Tipo de CT-e | N | | 0=Normal, 1=Complemento de valores, 2=Anulação de débito |
| 59 | CT-e referência | C | | |
| 60 | Modalidade da importação | N | | 1=Com crédito, 2=Compensação, 3=Regime especial, 4=Sem crédito, 5=Outras sem crédito |
| 61 | Código da informação complementar | N | | |
| 62 | Informação complementar | C | | |
| 63 | Classe de consumo | N | | energia/gás/comunicação |
| 64 | Tipo de ligação | N | | |
| 65 | Grupo de tensão | N | | |
| 66 | Tipo de assinante | N | | |
| 67 | kWh consumido | N | | |
| 68 | Valor fornecido/consumido de gás ou energia | Decimal | 2 | |
| 69 | Valor cobrado de terceiros | Decimal | 2 | |
| 70 | Tipo do documento de importação | N | | 0=Declaração de importação, 1=Declaração simplificada |
| 71 | Número do ato concessório Drawback | C | | |
| 72 | Natureza do frete PIS/COFINS | N | | modelos 08, 08B, 09, 10, 11, 26, 27, 57: 0=Venda ônus vendedor, 1=Venda ônus adquirente, 2=Compra c/ crédito, 3=Compra s/ crédito, 4=Transf. prod. acabados, 5=Transf. prod. em elaboração, 9=Outras |
| 73 | CST PIS/COFINS | N | | 50–99 p/ esses modelos. **Na devolução de venda (NF-e 55) é obrigatório** quando o acumulador calcula PIS/COFINS: no Presumido o sistema contábil aceitou 01 e 99 e recusou 50, 70, 98 (testado 06/12/2026); mandar também 75–78 |
| 74 | Base do crédito PIS/COFINS | N | | 03, 07, 13, 14 |
| 75 | Valor serviços/itens PIS/COFINS | Decimal | 2 | |
| 76 | Base de cálculo PIS/COFINS | Decimal | 2 | |
| 77 | Alíquota de PIS | Decimal | 2 | |
| 78 | Alíquota de COFINS | Decimal | 2 | |
| 79 | Chave da NFS-e | C | | |
| 80 | Número do processo ou ato concessório | C | | natureza do frete 1, 3, 4 ou 5 |
| 81 | Origem do processo | C | | 1=Justiça Federal, 3=SRF, 9=Outros |
| 82 | Data da escrituração | D | | quando documento extemporâneo |
| 83 | CFPS | N | | só DF |
| 84 | Natureza da receita PIS/COFINS | N | | modelos 07, 08, 08B, 09, 10, 11, 57 |
| 85 | CST IPI | C | | modelos 55, 01, 1B, 04 em regime especial c/ IPI/IPIM: 00, 01, 02, 03, 04, 05, 49 |
| 86 | Lançamentos de SCP | N | | código SCP |
| 87 | Tipo de serviço | N | | 1=Transporte de cargas, 2=Transporte de passageiros |
| 88 | Município destino | N | | CT-e 57 em devolução com DIFAL (145) e CFOP 2.xxx |
| 89 | Pedágio | Decimal | 2 | |
| 90 | IPI | Decimal | 2 | |
| 91 | ICMS ST | Decimal | 2 | |
| 92 | **Classificação de serviços prestados mediante cessão de mão de obra/empreitada – Tipo de serviço EFD-Reinf** | N | | p/ NF modelos 01, 1B, 03, 3A, 3B, 55, CT-e OS 67, 07, 08, 57 com INSS retido (26) a partir de 01/01/2017. Tabela 06 Reinf: 100000001 Limpeza/conservação/zeladoria, 100000002 Vigilância/segurança, 100000003 Construção civil, 100000004 Natureza rural, 100000005 Digitação, 100000006 Preparação de dados, 100000007 Acabamento, 100000008 Embalagem, 100000009 Acondicionamento, 100000010 Cobrança, 100000011 Coleta/reciclagem de lixo, 100000012 Copa, 100000013 Hotelaria, 100000014 Corte/ligação de serviços públicos, 100000015 Distribuição, 100000016 Treinamento e ensino, 100000017 Entrega de contas e documentos, 100000018 Ligação de medidores, 100000019 Leitura de medidores, 100000020 Manutenção de instalações/máquinas/equipamentos, 100000021 Montagem, 100000022 Operação de máquinas/equipamentos/veículos, 100000023 Operação de pedágio/terminal, 100000024 Operação de transporte de passageiros, 100000025 Portaria/recepção/ascensorista, 100000026 Recepção/triagem/movimentação de materiais, 100000027 Promoção de vendas/eventos, 100000028 Secretaria e expediente, 100000029 Saúde, 100000030 Telefonia/telemarketing, 100000031 Trabalho temporário (Lei 6.019/74) |
| 93 | Indicativo de prestação de serviço – EFD-Reinf | N | | mesmos modelos: 0=Não é obra de construção civil/sem matrícula de obra, 1=Obra – empreitada total, 2=Obra – empreitada parcial. **Confirmado em 06/12/2026 (NFS-e espécie 39 também):** com INSS retido, 92 e 93 são obrigatórios na nota, mesmo que o acumulador já tenha a classificação |
| 94 | Número do documento de arrecadação | C | | máx. 255 caracteres numéricos; só RS |

### 1010 – Entrada – Informações complementares (filho do 1000)
`|1010|código (N: 1=Interesse do Fisco, 2=Interesse do Contribuinte)|descrição (C, máx. 300)|`

### 1020 – Entrada – Impostos (filho do 1000) — um por imposto
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `1020` |
| 2 | **Código do imposto** | N | | código do imposto no sistema contábil (1=ICMS, 2=IPI, …) |
| 3 | Percentual de redução da BC | Decimal | 2 | |
| 4 | Base de cálculo | Decimal | 2 | |
| 5 | Alíquota | Decimal | 2 | |
| 6 | Valor do imposto | Decimal | 2 | |
| 7 | Valor de isentas | Decimal | 2 | |
| 8 | Valor de outras | Decimal | 2 | |
| 9 | Valor do IPI | Decimal | 2 | |
| 10 | Valor da substituição tributária | Decimal | 2 | |
| 11 | Valor contábil | Decimal | 2 | |
| 12 | Código do recolhimento do imposto | C | | **Obrigatório no INSS retido (26)** (testado em 06/12/2026): o texto tem de existir exatamente na tabela Códigos de Recolhimento do imposto no sistema contábil (ex.: `2631`; `2631-01` é recusado). IRRF/CRF o sistema contábil preenche sozinho |
| 13 | Valor não tributadas | Decimal | 2 | só GO |
| 14 | Valor parcela reduzida | Decimal | 2 | só GO |
| 15 | Alíquota interestadual | N | | 1=4,00; 2=12,00; 3=4,00 Dec. 52.194/2014 — só RS, imposto 27-ICMSA |
| 16 | **Natureza de rendimento (EFD-Reinf)** | N | | **não documentado na ajuda; descoberto por sondagem em 06/12/2026**: com IRRF (16) ou CRF (25) numa entrada, sem ele o sistema contábil avisa "Não foi informado a natureza de rendimento para o imposto". Ex.: 15003 |
| 17–19 | (não documentados) | | | o importador espera 19 campos |

### 1030 – Entrada – Estoque / itens (filho do 1000) — um por item
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `1030` |
| 2 | Código do produto | C | | conforme 0100 |
| 3 | Quantidade | Decimal | 2 | |
| 4 | Valor total | Decimal | 2 | base de cálculo + IPI |
| 5 | Valor IPI | Decimal | 2 | |
| 6 | Base de cálculo | Decimal | 2 | |
| 7 | Tipo de lançamento | N | | 1=Produto vinculado à nota, 2=Lançamento extra |
| 8 | Data | D | | |
| 9 | Número da DI | Decimal | 2 | |
| 10 | Código da situação tributária | N | | CST ICMS |
| 11 | Valor bruto do produto | Decimal | 2 | |
| 12 | Valor do desconto | Decimal | 2 | |
| 13 | Base de cálculo do ICMS | Decimal | 2 | |
| 14 | Base de cálculo do ICMS ST | Decimal | 2 | |
| 15 | Alíquota do ICMS | Decimal | 2 | |
| 16 | Produto incentivado | C | | S/N, só PE |
| 17 | Código da apuração | N | | só PE |
| 18 | Valor do frete | Decimal | 2 | |
| 19 | Valor do seguro | Decimal | 2 | |
| 20 | Valor das despesas acessórias | Decimal | 2 | |
| 21 | Quantidade de gasolina | Decimal | 3 | |
| 22 | Valor do ICMS | Decimal | 2 | |
| 23 | Valor da SUBTRI | Decimal | 2 | |
| 24 | Valor de isentas IPI | Decimal | 2 | |
| 25 | Valor de outras IPI | Decimal | 2 | |
| 26 | ICMS NFP | Decimal | 2 | |
| 27 | Valor unitário | Decimal | 6 | |
| 28 | Alíquota da ST | Decimal | 2 | |
| 29 | Código de tributação do IPI | N | | |
| 30 | Alíquota do IPI | Decimal | 2 | |
| 31 | Base de cálculo ISSQN | Decimal | 2 | |
| 32 | Alíquota do ISSQN | Decimal | 2 | |
| 33 | Valor ISSQN | Decimal | 2 | |
| 34 | CFOP | N | | |
| 35 | Série de fabricação do ECF | C | | |
| 36 | Alíquota do PIS | Decimal | 4 | |
| 37 | Valor do PIS | Decimal | 2 | |
| 38 | Alíquota da COFINS | Decimal | 4 | |
| 39 | Valor da COFINS | Decimal | 2 | |
| 40 | Custo total do produto | Decimal | 2 | |
| 41 | CST do PIS | N | | |
| 42 | Base de cálculo do PIS | Decimal | 2 | |
| 43 | CST da COFINS | N | | |
| 44 | Base de cálculo da COFINS | Decimal | 2 | |
| 45 | Chassi do veículo | C | | |
| 46 | Tipo de operação com o veículo | N | | 00=Concessionária, 01=Faturamento, 02=Venda, 99=Outras |
| 47 | Lote do medicamento | C | | |
| 48 | Quantidade de itens por lote | N | | |
| 49 | Data de validade | D | | |
| 50 | Data de fabricação do medicamento | D | | |
| 51 | Referência base de cálculo | N | | 00=Tabelado, 01=Negativa, 02=Positiva, 03=Neutra, 04=MVA, 05=Pauta |
| 52 | Valor tabelado/máximo | Decimal | 2 | |
| 53 | Número de série da arma | C | | |
| 54 | Número de série do cano | C | | |
| 55 | Enquadramento do IPI | C | | |
| 56 | Movimentação física do produto | C | | S/N |
| 57 | Unidade comercializada | C | | |
| 58 | Complemento da CFOP – Portaria CAT 17/99 | N | | |
| 59 | Tanque do combustível | N | | |
| 60 | Valor contábil do produto | Decimal | 2 | |
| 61 | Quantidade tributada PIS por unidade de medida | Decimal | 3 | |
| 62 | Valor unidade PIS por unidade de medida | Decimal | 4 | |
| 63 | Valor PIS por unidade de medida | Decimal | 2 | |
| 64 | Quantidade tributada COFINS por unidade de medida | Decimal | 3 | |
| 65 | Valor unidade COFINS por unidade de medida | Decimal | 4 | |
| 66 | Valor COFINS por unidade de medida | Decimal | 2 | |
| 67 | Base do crédito (PIS/COFINS) | N | | 01–18 |
| 68 | Número da nota/redução Z/cupom fiscal devolvido | N | | na devolução, sem 68/70/71 o sistema contábil avisa "Nota devolvida não informada, os produtos sem essa informação não serão utilizados para o cálculo de PIS e COFINS" |
| 69 | Descrição complementar | C | | |
| 70 | Nota devolvida – CST PIS | N | | |
| 71 | Nota devolvida – CST COFINS | N | | |
| 72 | Nota devolvida – Vínculo de crédito PIS | N | | |
| 73 | Nota devolvida – Vínculo de crédito COFINS | N | | |
| 74 | Exclusão PIS | Decimal | 2 | |
| 75 | Exclusão COFINS | Decimal | 2 | |
| 76 | Base de cálculo ICMS carga média | Decimal | 2 | |
| 77 | Alíquota ICMS carga média | Decimal | 2 | |
| 78 | Valor ICMS carga média | Decimal | 2 | |
| 79 | Número de série da máquina ECF – documento devolvido | N | | |
| 80 | PIS/COFINS – Percentual de redução na BC | Decimal | 2 | |
| 81 | Código de recolhimento PIS – nota devolvida | N | | |
| 82 | Código de recolhimento COFINS – nota devolvida | N | | |
| 83 | Código de recolhimento PIS | N | | |
| 84 | Código de recolhimento COFINS | N | | |
| 85 | Crédito presumido PIS/COFINS – PIS | Decimal | 2 | |
| 86 | Crédito presumido PIS/COFINS – COFINS | Decimal | 2 | |
| 87 | ICMS ST antecipação total – Base de cálculo | Decimal | 2 | |
| 88 | ICMS ST antecipação total – Alíquota | Decimal | 2 | |
| 89 | ICMS ST antecipação total – Valor | Decimal | 2 | |
| 90 | Código de recolhimento – IPI | C | | |
| 91 | **Código CEST** | N | | |
| 92 | ICMS ST retido – Base de cálculo | Decimal | 2 | compra de substituído; PR, MG, SC, RS, SP |
| 93 | ICMS ST retido – Valor | Decimal | 2 | idem |
| 94 | ICMS ST retido – Possui a tag no XML | C | | S/N |
| 95 | Identificador | C | | máx. 60 |
| 96 | ICMS próprio do substituto – Valor | Decimal | 2 | só PR |

### 1040 – Entrada – Informações municipais (filho do 1000)
`|1040|código da tabela municipal (N)|código do item da tabela (C, se a tabela usa lista)|descrição livre (C, se a tabela usa valor livre)|`

### 1050 – Entrada – Empreendimento imobiliário (filho do 1000)
`|1050|código do empreendimento (N)|custo total (Decimal)|exclusões da base de crédito (Decimal)|`
#### 1055 – Unidades (filho do 1050)
`|1055|código da unidade (N)|custo total (Decimal)|exclusões (Decimal)|`

### 1060 – Entrada – INSS receita bruta – receitas por atividade (filho do 1000)
`|1060|código de atividade INSS (N)|receita bruta (Dec2)|receita bruta total (Dec2)|desconto (Dec2)|IPI (Dec2)|ICMS ST (Dec2)|`

### 1070 – Entrada – EFD-Reinf – Processo administrativo/judicial (filho do 1000)
`|1070|número do processo (C, máx. 21)|código de suspensão (N, máx. 14)|valor não retido do INSS 26 (Dec2)|`

### 1081 – Entrada – Documentos referenciados – Notas (filho do 1000)
> **Testado (9900, devolução 505, acumulador 112):** descartado com a advertência "Acumulador não configurado
> para informar dados de documentos fiscais referenciados". A opção do acumulador (Notas II → "Informar dados
> de notas fiscais referenciadas") fica desabilitada no acumulador de devolução. Pode ser gerado, mas hoje não
> entra. Também não alimenta a grade "Nota Devolvida" que o PIS/COFINS cumulativo usa.
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1081` |
| 2 | Operação | N | 0=Entrada, 1=Saída |
| 3 | Documento | N | número |
| 4 | Cliente/Fornecedor | C | inscrição; se houver mais de um, usa o de menor código |
| 5 | Modelo | N | ver **Tabela de modelos (1081)** abaixo |
| 6 | Data de emissão | D | |
| 7 | Série | C | |
| 8 | Subsérie | N | |
| 9 | Emitente | N | 0=Emissão própria, 1=Terceiros |
| 10 | Chave da NF-e ou CT-e | N | |

**Tabela de modelos (1081):** 1=NF mod. 01; 4=NF de produtor 04; 5=NF/conta de energia elétrica 06; 6=NF de serviço de transporte 07;
7=CTRC 08; 8=Conhecimento aquaviário 09; 9=Conhecimento aéreo 10; 10=Conhecimento ferroviário 11; 11=Bilhete rodoviário 13;
12=Bilhete aquaviário 14; 13=Bilhete e nota de bagagem 15; 14=Bilhete ferroviário 16; 15=Despacho de transporte 17;
16=Resumo movimento diário 18; 17=Ordem de coleta 20; 18=NF serviço de comunicação 21; 19=NF serviço de telecomunicações 22;
20=Autorização de carregamento e transporte 24; 21=Manifesto de carga 25; 23=NF fatura serviço 03; 24=NF serviço 03; 25=GNRE 23;
26=Conhecimento multimodal 26; 27=NF/conta de água 29; 28=NF/conta de gás 28; 29=Manifesto de voo 30; 30=Bilhete/recibo do passageiro 31;
**31=NF-e 55**; 32=NF avulsa 1B; 34=NFS modelo simplificado 3A; 35=NFS avulsa 3B; 36=Conhecimento de transporte avulso 8B;
38=NF transporte ferroviário de carga 27; 39=NFS-e código 03; **40=CT-e 57**; **43=NFC-e 65**.

### 1082 – Entrada – Documentos referenciados – Cupons fiscais (filho do 1000)
`|1082|modelo (N: 2=NF venda a consumidor 02, 22=Cupom fiscal 2D, 33=Bilhete de passagem por ECF 2E, 37=NF venda consumidor on-line 02)|máquina ECF (nº de série)|caixa (N)|documento (N)|emissão (D)|número SAT (C)|chave CF-e (N)|`

### 1083 – Entrada – Documentos referenciados – Processos (filho do 1000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1083` |
| 2 | Identificador | C | |
| 3 | Origem | N | 0=SEFAZ, 1=Justiça Federal, 2=Justiça Estadual, 3=SECEX/SRF, 9=Outros |
| 4 | Seção judiciária | C | |
| 5 | Vara | C | |
| 6 | Código da natureza da ação judicial | N | se 1: 01 Decisão transitada a favor, 02 Não transitada a favor, 03 Liminar em MS, 04 Liminar em medida cautelar, 05 Antecipação de tutela, 06 Depósito em montante integral, 07 Medida em que a PJ não é autora, 08 Súmula vinculante STF, 99 Outros; se 3: 01 Processo adm. consulta, 02 Despacho decisório, 03 ADE, 04 ADI, 05 Decisão DRJ/CARF, 06 Auto de infração, 99 Outros |
| 7 | Data da sentença ou despacho | D | |
| 8 | Descrição do processo | C | |

### 1084 – Entrada – Documentos referenciados – Documentos de arrecadação (filho do 1000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1084` |
| 2 | Tipo | N | 0=Documento estadual de arrecadação, 1=GNRE, 4=Débito compensado com saldo credor (só RS) |
| 3 | UF favorecida | C | tipos 0/1 |
| 4 | Número | C | tipos 0/1 |
| 5 | Autenticação | C | tipos 0/1 |
| 6 | Vencimento | D | tipos 0/1 |
| 7 | Pagamento | D | tipos 0/1 |
| 8 | Valor | Decimal(2) | tipos 0/1 |
| 9 | Número da autorização de compensação | N | tipo 4 |
| 10 | Valor do crédito utilizado | Decimal(2) | tipo 4 |

### 1090 – Entrada – PIS/COFINS (filho do 1000; só modelos 08, 08B, 09, 10, 11, 26, 27, 57)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1090` |
| 2 | CST PIS/COFINS | N | 50–99 |
| 3 | Base de crédito PIS/COFINS | N | 03, 07, 13, 14 |
| 4 | Natureza de receita | N | |
| 5 | Valor contábil | Decimal(2) | |
| 6 | Exclusões PIS/COFINS | Decimal(2) | valor de IPI e SUBTRI |
| 7 | Alíquota do PIS | Decimal(4) | |
| 8 | Alíquota da COFINS | Decimal(4) | |
| 9 | Quantidade tributada | Decimal(3) | |
| 10 | Valor por unidade do PIS | Decimal(4) | |
| 11 | Valor por unidade da COFINS | Decimal(4) | |
| 12 | Valor do PIS | Decimal(2) | |
| 13 | Valor da COFINS | Decimal(2) | |
| 14 | Natureza do frete PIS/COFINS | N | 0–5, 9 (como 1000 campo 72) |
| 15 | Número do processo ou ato concessório | C | natureza 1, 3, 4, 5 |
| 16 | Origem do processo | N | 1, 3, 9 |
| 17 | Vínculo do crédito | N | 01 Alíquota básica, 02 Alíquota diferenciada, 05 Aquisição de embalagem, 06 Presumido agroindústria, 08 Importação, 99 Outros |
| 18 | Percentual de redução na BC | Decimal(2) | |
| 19 | Código de recolhimento PIS | C | |
| 20 | Código de recolhimento COFINS | C | |

### 1097 – Entrada – Dados do frete (SP; filho do 1000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1097` |
| 2 | Modalidade do frete | C | C=CIF, F=FOB |
| 3 | Modalidade do transporte | N | 1 Rodoviário, 2 Ferroviário, 3 Rodoferroviário, 4 Aquaviário, 5 Dutoviário, 6 Aéreo, 7 Outro |
| 4 | Frete por conta do | C | D=Destinatário, E=Emitente, O=Outro |
| 5–10 | Placa 1, UF placa 1, Placa 2, UF placa 2, Placa 3, UF placa 3 | C | |
| 11 | Razão social (transportador) | C | 150 |
| 12 | Tipo da inscrição | N | 1=CNPJ, 2=CPF |
| 13 | CNPJ/CPF transportador | C | |
| 14 | Inscrição estadual | C | |
| 15–21 | Endereço (C), número (N), bairro (C), complemento (C), cidade (N), UF (C), CEP (C) | | |
| 22 | Quantidade de volumes transportados | N | |
| 23 | Espécie | C | |
| 24 | Marca | C | |
| 25 | Numeração | C | |
| 26 | Peso líquido | Decimal(3) | |
| 27 | Peso bruto | Decimal(3) | |
| 28 | Tipo – local de saída | C | E=Emitente, O=Outro |
| 29–31 | CNPJ, UF, IE do local de saída | C | |
| 32 | Tipo – local de recebimento | C | D=Destinatário, O=Outro |
| 33–35 | CNPJ, UF, IE do local de recebimento | C | |

### 1120 – Entrada – Informações estaduais MG (filho do 1000)
`|1120|imposto sem aproveitamento de crédito|isentas|não tributadas|parcela de BC reduzida|diferidas|suspensas|substituição tributária|outras|` (todos Decimal 2)

### 1130 – Entrada – Tabela código COP – MT (filho do 1000)
`|1130|detalhamento COP (1 Entradas p/ CNAEs de energia elétrica, 2 Custos entradas COP 1, 3 Saídas inscrições centralizadas, 4 Saídas revendas a domicílio, 5 Entradas aquisições internas, 6 Vendas cláusula CIF, 8 Entradas COP sujeito rest. CAR, 9 Saídas COP sujeito rest. CAR)|`

### 1145 – Entrada – Informações estaduais RS (exclusão da GIA) (filho do 1000)
`|1145|exclusão GIA (N: 00 Sem exclusão, 01 Uso ou ativo fixo, 02 Prestação serv. ISS, 03 25% transf. pr. custo, 04 IPI, 05 Conserto/reparo, 06 Demonstração, 07 Depósito/armazém, 08 Alienação fiduciária, 09 Mercadorias de terceiros, 10 Parcela do ICMS, 11 Redução BC, 12 Subst. tributária, 13 ICMS substituído, 14 Subsídio, 15 Remessa p/ industrialização, 16 Saída p/ conserto, 17 Material uso/consumo, 18 Amostra grátis, 19 Simples remessa)|valor (Dec2)|`

### 1200 – Entrada – ICMS aquisição de empresa do Simples Nacional – SP (filho do 1000)
`|1200|base de cálculo ICMS SN (Dec2)|alíquota ICMS SN (Dec2)|valor ICMS SN (Dec2)|`

### 1300 – Entrada – Lançamentos contábeis (filho do 1000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1300` |
| 2 | Data do lançamento | D | |
| 3 | Conta contábil a débito | N | código reduzido |
| 4 | Conta contábil a crédito | N | código reduzido |
| 5 | Valor do lançamento | Decimal(2) | |
| 6 | Código do histórico contábil | N | conforme 0220 |
| 7 | Descrição do histórico | C | se código informado, só o complemento |
| 8 | Usuário | C | vazio = usuário que importa |
| 9 | Código da filial | N | código da filial no módulo de Contabilidade |

#### 1310 – Lançamentos contábeis – Centro de custos (filho do 1300 / registro 1000)
`|1310|centro de custos a débito (N)|centro de custos a crédito (N)|valor do rateio (Dec2)|`

#### 1330 – Lançamentos contábeis – DFC (filho do 1300)
`|1330|código do item na estrutura do DFC (N, método direto/indireto)|valor (Dec2)|`

### 1500 – Entrada – Parcelas (filho do 1000) — contas a pagar
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `1500` |
| 2 | Vencimento | D | |
| 3 | Valor | Decimal(2) | |
| 4 | Alíquota da CRF | Decimal(2) | |
| 5 | Valor da CRF | Decimal(2) | (PIS/COFINS/CSLL retidos) |
| 6 | Valor do IRRF | Decimal(2) | |
| 7 | Valor ISS retido | Decimal(2) | |
| 8 | Valor INSS retido | Decimal(2) | |
| 9 | Valor do FUNRURAL | Decimal(2) | |
| 10 | Valor do PIS retido | Decimal(2) | |
| 11 | Valor da COFINS retida | Decimal(2) | |
| 12 | Valor da CSLL retida | Decimal(2) | |
| 13 | Valor do IRRF pessoa física | Decimal(2) | |
| 14 | Número do título | C | |

## 2000 – Notas fiscais de saída
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `2000` |
| 2 | Código da espécie | N | | |
| 3 | Inscrição do cliente | C | | CNPJ, CPF, CEI, Outros ou CAEPF (vincula ao 0010) |
| 4 | **Código do acumulador** | N | | |
| 5 | CFOP | N | | |
| 6 | Código da exclusão da DIEF | N | | |
| 7 | Sigla do estado do cliente | C | | |
| 8 | Segmento | N | | |
| 9 | Número do documento | N | | |
| 10 | Série | C | | |
| 11 | Documento final | N | | |
| 12 | Data de saída | D | | |
| 13 | Data de emissão | D | | |
| 14 | Valor contábil | Decimal | 2 | |
| 15 | Valor de exclusão da DIEF | Decimal | 2 | |
| 16 | Observação | C | | |
| 17 | Código do município | N | | se o acumulador habilita: origem (CIF) ou destino (FOB); sem frete/terceiros = município do cliente |
| 18 | Modalidade de frete | C | | C=CIF, F=FOB |
| 19 | CFOP estendido/detalhamento | N | | só SE |
| 20 | Código de transferência de crédito | N | | só RS |
| 21 | Código da observação | N | | |
| 22 | Data do visto notas de transf. crédito ICMS | D | | só MG |
| 23 | Código da antecipação tributária | N | | |
| 24 | Fato gerador da CRF | C | | E=Emissão, P=Pagamento |
| 25 | Fato gerador da COSIRF | C | | E/P |
| 26 | Fato gerador do IRRFP | C | | E/P |
| 27 | Tipo de receita | N | | 1 Própria – serv. prestados, 2 Terceiros (co-faturamento), 3 Própria – cobrança de débitos, 4 Própria – venda de mercadorias, 5 Própria – serv. pré-pago, 6 Outras próprias, 7 Outras de terceiros |
| 28 | Valor do frete | Decimal | 2 | |
| 29 | Valor do seguro | Decimal | 2 | |
| 30 | Valor das despesas acessórias | Decimal | 2 | |
| 31 | Valor dos produtos | Decimal | 2 | |
| 32 | Valor da BC do ICMS ST | N | 2 | origem da SUBTRI: 0=Inf. complementares, 1=Quadro cálculo do imposto |
| 33 | Outras saídas | Decimal | 2 | só MG |
| 34 | Outras isentas | Decimal | 2 | só MG |
| 35 | Saídas isentas (cupom fiscal) | Decimal | 2 | só MG |
| 36 | Saídas isentas (NF mod. 02) | Decimal | 2 | só MG |
| 37 | Código do modelo do documento fiscal | N | | **na prática é a SITUAÇÃO do documento** (testado 06/12/2026): 00 Regular, 01 Extemporâneo, **02 Cancelado**, 03 Extemporâneo cancelado, 06 Complementar, 07 Extemporâneo complementar, 08 Regime especial. Com 02 a nota fica "Documento cancelado", valor contábil 0,00; mandar só o 2000 (sem 2020/2030: o ICMS do 2020 entraria na apuração), mas com CST 52, bases 54/55 e alíquotas 56/57 e chave |
| 38 | Código fiscal da prestação de serviço | N | | |
| 39 | Código da situação tributária | N | | |
| 40 | Subsérie | N | | |
| 41 | Tipo do título | N | | |
| 42 | Identificação do título | C | | |
| 43 | Inscrição estadual do cliente | C | | |
| 44 | Inscrição municipal do cliente | C | | |
| 45 | **Chave NF-e** | C | | só números |
| 46 | Código de recolhimento FETHAB | C | | |
| 47 | Responsável pelo recolhimento FETHAB | C | | E=Empresa, C=Cliente |
| 48 | Tipo de CT-e | N | | 0=Normal, 1=Complemento, 2=Anulação |
| 49 | CT-e referência | C | | só números |
| 50 | Código da informação complementar | N | | |
| 51 | Informações complementares | C | | |
| 52 | CST PIS/COFINS | N | | 01, 02, 07, 08, 09, 49, 99 p/ modelos 02E, 08, 08B, 09, 10, 11, 13, 14, 15, 18, 26, 27, 57 |
| 53 | Natureza da receita | N | | |
| 54 | Valor serviços/itens PIS/COFINS | Decimal | 2 | mesmos modelos |
| 55 | Base de cálculo PIS/COFINS | Decimal | 2 | mesmos modelos |
| 56 | Alíquota de PIS | Decimal | 2 | |
| 57 | Alíquota de COFINS | Decimal | 2 | |
| 58 | Quantidade kWh | Decimal | 2 | |
| 59 | CST IPI | C | | modelos 55, 01, 1B, 04 em regime especial c/ IPI/IPIM: 50 Tributada, 51 Alíquota zero, 52 Isenta, 53 Não tributada, 54 Imune, 55 Suspensão, 99 Outras |
| 60 | Tipo de assinante | N | | 1 Comercial/industrial, 2 Poder público, 3 Residencial/PF, 4 Público, 5 Semipúblico, 6 Outros |
| 61 | Tipo de crédito acumulado | N | | só SP (tabela enquadramento legal – crédito acumulado) |
| 62 | Lançamentos de SCP | N | | |
| 63 | Período da prestação do serviço | D | | mm/aaaa, só SP |
| 64 | Data inicial – prestação do serviço | D | | só SP |
| 65 | Data final – prestação do serviço | D | | só SP |
| 66 | Tipo de serviço | N | | 1=Transporte de cargas, 2=Transporte de passageiros |
| 67 | Emitente | C | | P=Próprio, T=Terceiros (vazio = Próprio) |
| 68 | Pedágio | Decimal | 2 | |
| 69 | IPI | Decimal | 2 | |
| 70 | ICMS ST | Decimal | 2 | |
| 71 | Classificação de serviços cessão de mão de obra/empreitada – Tipo de serviço EFD-Reinf | N | | tabela 06 Reinf (100000001–100000031), como no 1000 campo 92 |
| 72 | Tipo de atendimento | N | | 0 Não se aplica, 1 Presencial, 2 Não presencial internet, 3 Não presencial teleatendimento, 5 Presencial fora do estabelecimento, 9 Não presencial outros |
| 73 | Consumidor final | N | | 0=Não, 1=Sim |
| 74 | Indicativo de prestação de serviço – EFD-Reinf | N | | 0 / 1 / 2 (como no 1000 campo 93) |

### 2010 – Saída – Informações complementares (filho do 2000)
`|2010|código (1=Interesse do Fisco, 2=Interesse do Contribuinte)|descrição (máx. 300)|`

### 2020 – Saída – Impostos (filho do 2000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2020` |
| 2 | Código do imposto | N | |
| 3 | Percentual de redução da BC | Decimal(2) | |
| 4 | Base de cálculo | Decimal(2) | |
| 5 | Alíquota | Decimal(2) | |
| 6 | Valor do imposto | Decimal(2) | |
| 7 | Valor de isentas | Decimal(2) | |
| 8 | Valor de outras | Decimal(2) | |
| 9 | Valor contábil | Decimal(2) | |
| 10 | Valor não tributadas | Decimal(2) | só GO |
| 11 | Valor parcela reduzida | Decimal(2) | só GO |
| 12 | Valor do IPI | Decimal(2) | só BA |
| 13 | Código do recolhimento do imposto | C | |

### 2030 – Saída – Estoque / itens (filho do 2000)
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `2030` |
| 2 | Código do produto | C | | |
| 3 | Quantidade | Decimal | | |
| 4 | Valor total | Decimal | | base de cálculo + IPI |
| 5 | Valor IPI | Decimal | | |
| 6 | Base de cálculo | Decimal | | |
| 7 | Tipo de lançamento | N | | 1=Vinculado à nota, 2=Lançamento extra |
| 8 | Data | D | | |
| 9 | CST do ICMS | N | | |
| 10 | Valor bruto do produto | Decimal | 2 | |
| 11 | Valor do desconto | Decimal | 2 | |
| 12 | Base de cálculo do ICMS | Decimal | 2 | |
| 13 | Base de cálculo do ICMS ST | Decimal | 2 | |
| 14 | Alíquota do ICMS | Decimal | 2 | |
| 15 | Código do chassi do veículo | C | | |
| 16 | Produto incentivado | C | | S/N, só PE |
| 17 | Código de apuração | N | | só PE |
| 18 | Situação tributária do produto quanto ao ECF | C | | só SE |
| 19 | Valor do frete | Decimal | 2 | |
| 20 | Valor do seguro | Decimal | 2 | |
| 21 | Valor das despesas acessórias | Decimal | 2 | |
| 22 | Quantidade de gasolina | Decimal | 3 | |
| 23 | Valor do ICMS | Decimal | 2 | |
| 24 | Valor da SUBTRI | Decimal | 2 | |
| 25 | Valor de isentas IPI | Decimal | 2 | |
| 26 | Valor de outras IPI | Decimal | 2 | |
| 27 | Valor unitário | Decimal | 3 | |
| 28 | Alíquota da ST | Decimal | 2 | |
| 29 | Código de tributação do IPI | N | | |
| 30 | Alíquota de IPI | Decimal | 2 | |
| 31 | Base de cálculo ISSQN | Decimal | 2 | |
| 32 | Alíquota de ISSQN | Decimal | 2 | |
| 33 | Valor do ISSQN | Decimal | 2 | |
| 34 | Lote de medicamento | C | | |
| 35 | Data da validade | D | | |
| 36 | Referência base de cálculo | N | | 00 Tabelado, 01 Negativa, 02 Positiva, 03 Neutra, 04 MVA, 05 Pauta |
| 37 | Valor tabelado/máximo | Decimal | 2 | |
| 38 | Número de série da arma | C | | |
| 39 | Número de série do cano | C | | |
| 40 | Tipo de operação com veículo | N | | 00, 01, 02, 99 |
| 41 | Quantidade cancelada | Decimal | 2 | |
| 42 | Valor do cancelamento | Decimal | 2 | |
| 43 | Isentas de ICMS | Decimal | 2 | |
| 44 | Não incidência de ICMS | Decimal | 2 | |
| 45 | Valor acumulado adquirido com ST | Decimal | 2 | |
| 46 | Data de fabricação do medicamento | D | | |
| 47 | Série de fabricação do ECF | C | | |
| 48 | CST do PIS | N | | |
| 49 | Base de cálculo do PIS | Decimal | 2 | |
| 50 | Alíquota do PIS | Decimal | 4 | |
| 51 | Valor do PIS | Decimal | 2 | |
| 52 | CST da COFINS | Decimal | 2 | (sic, no manual) |
| 53 | Base de cálculo da COFINS | Decimal | 2 | |
| 54 | Alíquota da COFINS | Decimal | 4 | |
| 55 | Valor da COFINS | Decimal | 2 | |
| 56 | Quantidade de itens por lote de medicamento | N | | |
| 57 | Enquadramento do IPI | C | | |
| 58 | Quantidade (16,5) | Decimal | 5 | |
| 59 | Movimentação física do produto | C | | S/N |
| 60 | Unidade comercializada | C | | |
| 61 | Código do bico | N | | varejista de combustíveis |
| 62 | Valor contábil do produto | Decimal | 2 | |
| 63–68 | PIS/COFINS por unidade de medida: qtde tributada PIS (3), valor unidade PIS (4), valor PIS (2), qtde tributada COFINS (3), valor unidade COFINS (4), valor COFINS (2) | Decimal | | |
| 69 | Nota devolvida – nota de entrada | N | | número da nota |
| 70 | Descrição complementar | C | | |
| 71 | Natureza da receita PIS | N | | |
| 72 | Natureza da receita COFINS | N | | |
| 73 | Exclusão cooperativa | Decimal | 2 | |
| 74 | Nota devolvida – CST PIS | N | | |
| 75 | Nota devolvida – CST COFINS | N | | |
| 76 | Data | D | | |
| 77 | Vínculo de crédito PIS | N | | 01 Alíq. básica, 02 Alíq. diferenciada, 03 Alíq. por unidade de produto, 05 Embalagem, 06 Presumido agroindústria, 08 Importação, 99 Outros |
| 78 | Vínculo de crédito COFINS | N | | idem |
| 79–84 | PIS sobre frete/seguro/despesas: BC frete, imposto frete, BC seguro, imposto seguro, BC despesas acessórias, imposto despesas | Decimal | 2 | só modelos 01 e 55 |
| 85–90 | COFINS sobre frete/seguro/despesas: idem | Decimal | 2 | só modelos 01 e 55 |
| 91 | Código do tanque | N | | varejista de combustíveis com mais de um tanque por bico |
| 92 | Base de cálculo ICMS carga média | N | | |
| 93 | Alíquota ICMS carga média | N | | |
| 94 | Valor ICMS carga média | N | | |
| 95 | PIS/COFINS – Percentual de redução na BC | N | | |
| 96 | ICMS DIFAL não contribuinte – Base de cálculo | Decimal | 2 | |
| 97 | ICMS DIFAL não contribuinte – Alíquota | Decimal | 2 | |
| 98 | ICMS DIFAL não contribuinte – Valor UF origem | Decimal | 2 | |
| 99 | ICMS DIFAL não contribuinte – Valor UF destino | Decimal | 2 | |
| 100 | ICMS DIFAL não contribuinte – Valor FCP | Decimal | 2 | |
| 101 | Código de recolhimento PIS – nota devolvida | Decimal | 2 | (sic) |
| 102 | Código de recolhimento COFINS – nota devolvida | Decimal | 2 | (sic) |
| 103 | Código do recolhimento PIS | Decimal | 2 | (sic) |
| 104 | Código do recolhimento COFINS | Decimal | 2 | (sic; comentário do manual fala em "percentual de redução") |
| 105 | Código de recolhimento – IPI | C | | |
| 106 | **Código CEST** | N | | |
| 107 | PR – Código do benefício | C | | tabela 5.2 Valores declaratórios de ICMS do SPED Fiscal (cBenef) |
| 108 | Identificador | C | | máx. 60 |

### 2040 – Saída – Informações municipais (filho do 2000)
Igual ao 1040: `|2040|código da tabela municipal|código do item|descrição livre|`

### 2050 – Saída – Partilha ICMS (DIFAL EC 87/2015) (filho do 2000)
`|2050|partilha DIFAL não contribuinte – valor UF origem (Dec2)|valor UF destino (Dec2)|valor FCP (Dec2)|`

### 2060 – Saída – INSS receita bruta – receitas por atividade (CPRB) (filho do 2000)
Igual ao 1060: `|2060|código de atividade INSS|receita bruta|receita bruta total|desconto|IPI|ICMS ST|`

### 2070 – Saída – EFD-Reinf – Processo administrativo/judicial (filho do 2000)
Igual ao 1070: `|2070|nº do processo (21)|código de suspensão (14)|valor não retido INSS 26|`

### 2080 – Saída – Lançamentos beneficiários (filho do 2000)
`|2080|nome do beneficiário (obrig. se sem CPF)|CPF|data de nascimento (obrig. se sem CPF)|valor (Dec2)|`

### 2081 – Saída – Documentos referenciados – Notas (filho do 2000)
Igual ao 1081 (operação 0/1, documento, cliente/fornecedor, modelo — mesma tabela de modelos, data de emissão, série, subsérie, emitente 0/1, chave NF-e/CT-e).

### 2082 – Saída – Documentos referenciados – Cupons fiscais (filho do 2000)
Igual ao 1082: `|2082|modelo (2, 22, 33, 37)|máquina ECF|caixa|documento|emissão|número SAT|chave CF-e|`

### 2083 – Saída – Documentos referenciados – Processos (filho do 2000)
Igual ao 1083 (identificador, origem 0/1/2/3/9, seção judiciária, vara, natureza da ação, data da sentença — aqui tipo N —, descrição).

### 2084 – Saída – Documentos referenciados – Documentos de arrecadação (filho do 2000)
`|2084|tipo (0=Doc. estadual de arrecadação, 1=GNRE)|UF favorecida|número|autenticação|vencimento (D)|pagamento (D)|valor (Dec2)|`

### 2090 – Saída – PIS/COFINS (filho do 2000; só modelos 02E, 08, 08B, 09, 10, 11, 13, 14, 15, 18, 26, 27, 57)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2090` |
| 2 | CST PIS/COFINS | N | 01, 02, 07, 08, 09, 49, 99 |
| 3 | Natureza de receita | N | só CST 07, 08, 09 |
| 4 | Valor contábil | Decimal(2) | |
| 5 | Exclusões PIS/COFINS | Decimal(2) | |
| 6 | Alíquota do PIS | Decimal(4) | |
| 7 | Alíquota da COFINS | Decimal(4) | |
| 8 | Quantidade tributada | Decimal(3) | |
| 9 | Valor por unidade do PIS | Decimal(4) | |
| 10 | Valor por unidade da COFINS | Decimal(4) | |
| 11 | Valor do PIS | Decimal(2) | |
| 12 | Valor da COFINS | Decimal(2) | |
| 13 | Exclusão cooperativa | Decimal(2) | só natureza jurídica 01 – cooperativa |
| 14 | Percentual de redução na BC | Decimal(2) | |
| 15 | Código de recolhimento PIS | C | |
| 16 | Código de recolhimento COFINS | C | |

### 2091 – Saída – PIS/COFINS entidades financeiras e equiparadas (filho do 2000)
`|2091|CST PIS/COFINS (N)|código da receita (C, tabela de código de receita)|valor contábil (Dec2)|alíquota PIS (Dec4)|alíquota COFINS (Dec4)|valor PIS (Dec2)|valor COFINS (Dec2)|`

### 2094 – Saída – Exportação (filho do 2000; só se o cliente tem UF = EX)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2094` |
| 2 | Declaração de exportação – Número | C/N | DU-E direta/indireta = caractere; demais = numérico |
| 3 | Declaração de exportação – Data | D | |
| 4 | Declaração de exportação – Data de averbação | D | |
| 5 | Declaração de exportação – Código da moeda | N | |
| 6 | Declaração de exportação – Valor do despacho | Decimal | |
| 7 | Natureza da exportação | C | D=Direta, I=Indireta, DS=Direta simplificado, IS=Indireta simplificado, DUE=DU-E direta, DUEI=DU-E indireta |
| 8 | Conhecimento de embarque – Número | N | |
| 9 | Conhecimento de embarque – Data | D | |
| 10 | Conhecimento de embarque – Tipo | N | 01 AWB, 02 MAWB, 03 HAWB, 04 COMAT, 06 R. Expressas, 07 Etiq. R. Expressas, 08 HR. Expressas, 09 AV7, 10 BL, 11 MBL, 12 HBL, 13 CRT, 14 DSIC, 16 COMAT BL, 17 RWB, 18 HRWB, 19 TIF/DTA, 20 CP2, 91 Não IATA, 92 MNAO IATA, 93 HNAO IATA, 99 Outros |
| 11 | Registro de exportação – Número | N | se natureza direta/indireta |
| 12 | Registro de exportação – Data | D | idem |
| 13 | País de destino da mercadoria diferente do cliente da nota | C | S/N |
| 14 | Código do país de destino da mercadoria | N | se 13 = S |

#### 2095 – Exportação – Dados das notas de remessa (filho do 2000; exportação indireta / IS / DUE indireta)
`|2095|fornecedor (N)|nota (N)|espécie (N)|emissão (D)|série (C)|subsérie (N)|nota exportada integralmente (S/N)|chave NF-e (C, se modelo 55)|memorando (N)|`

##### 2096 – Notas de remessa – Produtos (filho do 2095)
`|2096|código do produto (C)|unidade (C)|quantidade (Dec)|valor unitário (Dec)|valor do produto (Dec)|identificador (C, máx. 60)|`

### 2097 – Saída – Dados do conhecimento de transporte (filho do 2000; modelos 07, 08, 08B, 57)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2097` |
| 2 | Remetente | C | inscrição; obrigatório se frete F-FOB ou T-Terceiros |
| 3 | Destinatário | C | obrigatório se frete C-CIF ou T-Terceiros |
| 4 | Consignatário | C | inscrição |
| 5 | Redespacho | N | 1=Remetente, 2=Destinatário, 9=Outros |
| 6 | Placa do veículo | C | |
| 7 | UF da placa | C | |
| 8 | Número do despacho | N | só NF transporte ferroviário de carga (27) |
| 9 | Redespachante | C | |
| 10 | Município de origem | N | IBGE |
| 11 | Município de destino | N | IBGE |
| 12 | Líquido do frete | Decimal(2) | |
| 13 | SEC/CAT | Decimal(2) | |
| 14 | Despacho | Decimal(2) | |
| 15 | Pedágio | Decimal(2) | |
| 16 | Outros valores | Decimal(2) | |
| 17 | Quantidade | Decimal(2) | |
| 18 | Unidade | C | 1=KG, 2=M3, L=Litro |
| 19 | Renavam do veículo | N | |
| 20 | Nome do condutor | C | |
| 21 | CPF do condutor | C | só números |
| 22 | Data término | D | |
| 23 | Km percorridos | Decimal(1) | |

#### 2098 – Conhecimento – Notas fiscais que acobertam a carga (filho do 2097)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2098` |
| 2 | Modelo | C | 01=NF, 02=NF venda consumidor, 04=NF produtor, 55=NF-e, 57=CT-e |
| 3 | Série | C | |
| 4 | Subsérie | C | |
| 5 | Número | N | |
| 6 | Data de emissão | D | |
| 7 | Valor | Decimal(2) | |
| 8 | Chave NF-e | C | só números |
| 9 | Valor das mercadorias | Decimal(2) | |
| 10 | Quantidade de volumes | Decimal(4) | |
| 11 | Peso bruto volumes | Decimal(3) | |
| 12 | Peso líquido volumes | Decimal(3) | |
| 13 | Condição do participante | N | 1 Emitente, 2 Remetente não emitente, 3 Destinatário/tomador, 4 Consignatário, 6 Consignante |
| 14 | Razão social | C | 150 |
| 15 | SUFRAMA | C | |

### 2100 – Saída – Exportação (filho do 2000; cliente UF = EX)
Campos: 1 fixo `2100`; 2 nº declaração (C/N); 3 data; 4 data de averbação; 5 código da moeda; 6 valor do despacho; 7 natureza D/I/DS/IS/DUE/DUEI;
8 conhecimento de embarque – número; 9 – data; 10 – tipo (mesma tabela do 2094); 11 país de destino diferente do cliente (S/N); 12 código do país de destino.
(Diferente do 2094: o registro de exportação vai para o filho 2101.)

#### 2101 – Saída – Registro de exportação (filho do 2100)
`|2101|registro de exportação – número (N)|registro de exportação – data (D)|código do produto (C)|identificador (C, máx. 60)|`

### 2110 – Saída – Itens da TARE e/ou decreto – DF (filho do 2000)
`|2110|item (C)|valor contábil (Dec2)|diferencial de alíquota (Dec2)|valor do imposto (Dec2)|`

### 2120 – Saída – Informações estaduais MG (filho do 2000)
`|2120|isentas|não tributadas|parcela de BC reduzida|diferidas|suspensas|substituição tributária|outras|` (Dec2)

### 2130 – Saída – Informações estaduais RJ (filho do 2000)
`|2130|preço da mercadoria sem abatimento (Dec2)|valor do ICMS abatido (Dec2)|`

### 2140 – Saída – Informações estaduais RS (Anexo VA e VB) (filho do 2000)
`|2140|anexo (05A=Anexo VA, 05B=Anexo VB)|código do detalhamento (N)|valor (Dec2)|`

### 2145 – Saída – Informações estaduais RS (exclusão da GIA) (filho do 2000)
Igual ao 1145: `|2145|exclusão GIA (00–19)|valor (Dec2)|`

### 2150 – Saída – Informações estaduais RS (filho do 2000)
`|2150|código da natureza (01 Transporte, 02 Energia elétrica – distribuição, 03 Comunicação, 04 Água, 05 Vendas fora do estabelecimento, 06 Energia elétrica – geração, 09 Regime especial)|`

### 2170 – Saída – Tabela código COP – MT (filho do 2000)
Igual ao 1130: `|2170|detalhamento COP (1–6, 8, 9)|`

### 2180 – Saída – Detalhamento de isentas – MT (filho do 2000)
`|2180|código do detalhamento (N)|valor (Decimal)|`

### 2190 – Saída – Informações estaduais SC (filho do 2000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2190` |
| 2 | Diferidas | Decimal(2) | |
| 3 | Suspensão | Decimal(2) | |
| 4 | Substituição tributária | Decimal(2) | |
| 5 | Outras | Decimal(2) | |
| 6 | Tipo de atividade p/ rateio do valor adicionado – DIME | N | 001 Transporte, 002 Telecomunicações, 003 Energia por demanda contratada (CFOP 5257), 004 Distribuidor de energia, 005 Gás natural, 006 Marketing direto, 007 Depósito/CD que entrega mercadoria vendida por outro estabelecimento, 008 Alimentos preparados, 009 Art. 10-B RICMS-SC exportador, 010 Art. 10-C RICMS-SC, 011 Energia de fonte hidráulica produzida no mês, 012 Energia adquirida de terceiros e comercializada, 501–506 Detentor de TTD (Central Integrada de Distribuição; demonstrativo auxiliar do livro de saídas; gerador com inscrição única de várias PCHs; saídas de partes e peças de um todo; transmissão da propriedade do produto final; trading – importação por conta e ordem nos CFOP 5949/6949) |

### 2200 – Saída – ICMS devolução de aquisição de empresa do Simples Nacional – SP (filho do 2000)
`|2200|base de cálculo ICMS SN (Dec2)|alíquota ICMS SN (Dec2)|valor ICMS SN (Dec2)|`

### 2300 – Saída – Lançamentos contábeis (filho do 2000)
Igual ao 1300: `|2300|data do lançamento|conta débito (reduzido)|conta crédito (reduzido)|valor (Dec2)|código do histórico (0220)|descrição/complemento do histórico|usuário|código da filial|`
#### 2310 – Centro de custos (filho do 2300)
`|2310|centro de custos a débito|centro de custos a crédito|valor do rateio (Dec2)|`
#### 2330 – DFC (filho do 2300)
`|2330|código do item na estrutura do DFC|valor (Dec2)|`

### 2500 – Saída – Parcelas (filho do 2000) — contas a receber
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `2500` |
| 2 | Vencimento | D | |
| 3 | Valor | Decimal(2) | |
| 4 | Alíquota da CRF | Decimal(2) | |
| 5 | Valor da CRF | Decimal(2) | |
| 6 | Valor do IRRF | Decimal(2) | |
| 7 | Valor ISS retido | Decimal(2) | |
| 8 | Valor INSS retido | Decimal(2) | |
| 9 | Alíquota do PIS da COSIRF | Decimal(2) | (retenção por órgão público – IN 1.234) |
| 10 | Valor do PIS da COSIRF | Decimal(2) | |
| 11 | Alíquota da COFINS da COSIRF | Decimal(2) | |
| 12 | Valor da COFINS da COSIRF | Decimal(2) | |
| 13 | Alíquota da CSLL da COSIRF | Decimal(2) | |
| 14 | Valor da CSLL da COSIRF | Decimal(2) | |
| 15 | Alíquota do IRPJ da COSIRF | Decimal(2) | |
| 16 | Valor do IRPJ da COSIRF | Decimal(2) | |
| 17 | Valor do IRRFP | Decimal(2) | |
| 18 | Valor do PIS retido | Decimal(2) | |
| 19 | Valor da COFINS retida | Decimal(2) | |
| 20 | Valor da CSLL retida | Decimal(2) | |
| 21 | Valor do FUNRURAL | Decimal(2) | |
| 22 | Número do título | C | |

## 3000 – Notas fiscais de serviço (serviços prestados, ISS)
> **Testado em 06/12/2026 (empresa 9900, acumulador 300 "PRESTAÇÃO SERVIÇOS A VISTA").** Importadas duas
> notas de serviço sem advertências, com 3000 = **32 campos** e 3020 = **11 campos** (a ajuda lista 30 e 10).
> - Espécies de serviço na tabela do sistema contábil: 31 NF de Serviços, 32/33 NF de Serviços (modelos simplificado
>   e avulso), 39 **NFS-e**, 41 NF Serviço Abrasf, 46 **NFS-e Padrão Nacional** (modelo código 03).
> - **Espécie 46 aceita e grava a chave de 50 dígitos no campo 25.** Composição da chave: município (7),
>   ambiente (1), tipo de inscrição (1), CNPJ (14), nº (13), AAMM (4), código (9) e DV módulo 11 (1).
> - **Campo 19 (município) aceita o código IBGE** (3106200); o sistema contábil converte para o código interno
>   (1411 BELO HORIZONTE).
> - Campos usados: 2 espécie, 3 CNPJ do cliente, 4 UF, 5 acumulador, 6 série, 7 nº, 8 segmento 1,
>   10/11 datas, 12 valor contábil, 15–18 fato gerador `E`, 19 município, 25 chave, 29 valor dos serviços,
>   30 desconto.
> - 3020 do ISS (imposto 3): base, alíquota, valor e valor contábil. Ele aparece na nota porque o ISS é
>   "lançado por nota" (T = L) no acumulador.
> - Sem 3030: o acumulador 300 não tem "Digitação de Estoque" e não gera parcelas.
>
> **Retenções e parcelas (acumulador 303, testado em 06/12/2026):**
> - Os impostos retidos vão no 3020: 18 ISS retido, 16 IRRF, 25 CRF, 26 INSS retido. O código de
>   recolhimento é preenchido pelo sistema contábil.
> - **Com INSS retido, os campos 27 (tipo de serviço Reinf, ex.: 100000001) e 28 (indicativo de obra, 0) são
>   obrigatórios.** Sem eles a nota dá erro.
> - Com fato gerador `P` nos campos 15/16 (CRF/IRRF), as retenções aparecem nas parcelas 3500. Mesmo assim,
>   **mande também o 3020 de CRF/IRRF**: sem ele a retenção não abate PIS/COFINS na apuração (seção 5300).
| Nº | Campo | Tipo | Dec | Observação |
|---|---|---|---|---|
| 1 | Identificação | C | | Fixo `3000` |
| 2 | Código da espécie | N | | |
| 3 | Inscrição do cliente | C | | CNPJ, CPF, CEI, Outros ou CAEPF |
| 4 | Sigla da UF do cliente | C | | |
| 5 | **Código do acumulador** | N | | |
| 6 | Série | C | | |
| 7 | Número do documento | N | | |
| 8 | Segmento | N | | |
| 9 | Documento final | N | | |
| 10 | Data do serviço | D | | |
| 11 | Data da emissão | D | | |
| 12 | Valor contábil | Decimal | 2 | |
| 13 | Observação | C | | |
| 14 | Código da observação | N | | |
| 15 | Fato gerador da CRF | C | | E=Emissão, P=Pagamento |
| 16 | Fato gerador do IRRF | C | | E/P |
| 17 | Fato gerador da COSIRF | C | | E/P |
| 18 | Fato gerador do IRRFP | C | | E/P |
| 19 | Código do município | N | | (local da prestação) |
| 20 | Código do modelo do documento | N | | |
| 21 | Código fiscal da prestação de serviço | N | | |
| 22 | Subsérie | C | | |
| 23 | Inscrição estadual do cliente | C | | |
| 24 | Inscrição municipal do cliente | C | | |
| 25 | **Chave da NFS-e** | C | | só espécie vinculada a NFS-e código 03 |
| 26 | Lançamentos de SCP | N | | |
| 27 | Classificação de serviços cessão de mão de obra/empreitada – Tipo de serviço EFD-Reinf | N | | tabela 06 Reinf |
| 28 | Indicativo de prestação de serviço – EFD-Reinf | N | | 0 / 1 / 2 |
| 29 | Valor serviços | Decimal | 2 | preenche o campo "Valor serviços" |
| 30 | Desconto | Decimal | 2 | preenche o campo "Desconto" |

### 3010 – Serviço – Informações complementares (filho do 3000)
`|3010|código (1=Fisco, 2=Contribuinte)|descrição (máx. 300)|`

### 3020 – Serviço – Impostos (filho do 3000)
`|3020|código do imposto (N)|% redução BC|base de cálculo|alíquota|valor do imposto|isentas|outras|valor contábil|código do recolhimento (C)|` (valores Dec2)
O importador espera 11 campos. Gerar o 11º vazio no fim da linha.

### 3030 – Serviço – Itens (filho do 3000)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `3030` |
| 2 | Código do produto (serviço) | C | |
| 3 | Data da movimentação | D | |
| 4 | Quantidade | Decimal(2) | |
| 5 | Valor do produto | Decimal(2) | |
| 6 | Valor do desconto | Decimal(2) | |
| 7 | Valor unitário | Decimal(4) | |
| 8 | CST do ISSQN | N | |
| 9 | Base de cálculo do ISSQN | Decimal(2) | |
| 10 | Alíquota do ISSQN | Decimal(2) | |
| 11 | Valor do ISSQN | Decimal(3) | |
| 12 | Isentas do ISSQN | Decimal(2) | |
| 13 | Não incidência de ISSQN | Decimal(2) | |
| 14 | ISS retido | Decimal(2) | |
| 15 | Quantidade cancelada | Decimal(3) | |
| 16 | Valor de cancelamento | Decimal(2) | |
| 17 | CST do PIS | N | |
| 18 | Base de cálculo do PIS | Decimal(2) | |
| 19 | Alíquota do PIS | Decimal(4) | |
| 20 | Valor do PIS | Decimal(2) | |
| 21 | CST da COFINS | N | |
| 22 | Base de cálculo da COFINS | Decimal(2) | |
| 23 | Alíquota da COFINS | Decimal(4) | |
| 24 | Valor da COFINS | Decimal(2) | |
| 25 | Descrição complementar | C | |
| 26 | Natureza da receita PIS | N | |
| 27 | Natureza da receita COFINS | N | |
| 28 | Exclusão cooperativa | Decimal(2) | |
| 29 | PIS/COFINS – Percentual de redução na BC | Decimal(2) | |
| 30 | Código de recolhimento PIS | N | |
| 31 | Código de recolhimento COFINS | N | |
| 32 | Identificador | C | máx. 60 |

### 3040 – Serviço – Informações municipais (filho do 3000)
`|3040|código da tabela municipal (N)|código do item da tabela (C)|descrição livre (C)|`

### 3060 – Serviço – INSS receita bruta – receitas por atividade (filho do 3000)
Igual ao 1060/2060.

### 3070 – Serviço – EFD-Reinf – Processo administrativo/judicial (filho do 3000)
Igual ao 1070/2070.

### 3080 – Serviço – Lançamentos beneficiários (filho do 3000)
Igual ao 2080: `|3080|nome|CPF|data de nascimento|valor|`

### 3090 – Serviço – PIS/COFINS (filho do 3000; só modelos 08, 08B, 09, 10, 11, 26, 27, 57)
`|3090|CST PIS/COFINS|natureza de receita|valor contábil (Dec2)|exclusões (Dec2)|alíquota PIS (Dec4)|alíquota COFINS (Dec4)|quantidade tributada (Dec3)|valor por unidade PIS (Dec4)|valor por unidade COFINS (Dec4)|valor PIS (Dec2)|valor COFINS (Dec2)|exclusão cooperativa (Dec2)|código de recolhimento PIS (C)|código de recolhimento COFINS (C)|% redução na BC (Dec2)|`

### 3091 – Serviço – PIS/COFINS entidades financeiras e equiparadas (filho do 3000)
Igual ao 2091.

### 3300 – Serviço – Lançamentos contábeis (filho do 3000)
Igual ao 1300/2300 (data, conta débito, conta crédito, valor, código do histórico, complemento, usuário, filial).
#### 3310 – Centro de custos (filho do 3300) — igual ao 1310.
#### 3330 – DFC (filho do 3300) — igual ao 1330.

### 3500 – Serviço – Parcelas (filho do 3000)
> **Testado: 21 campos.** O campo 3 é o valor **líquido** da parcela. O sistema contábil soma as retenções da linha
> (CRF, IRRF etc.) para chegar ao bruto, e a soma dos brutos deve fechar com o valor contábil da nota.

Igual ao 2500, sem o FUNRURAL: 2 vencimento; 3 valor; 4–5 alíquota/valor CRF; 6 IRRF; 7 ISS retido; 8 INSS retido; 9–16 alíquota/valor de PIS, COFINS, CSLL e IRPJ da COSIRF; 17 IRRFP; 18 PIS retido; 19 COFINS retida; 20 CSLL retida; 21 número do título.

---
# CUPOM FISCAL / ECF (legado)

## 4000 – Reduções Z
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `4000` |
| 2 | Número de série da máquina ECF | C | |
| 3 | Contador de reinício | N | |
| 4 | Data da redução Z | D | |
| 5 | Contador de redução Z | N | |
| 6 | COO inicial | N | |
| 7 | COO final | N | |
| 8 | Quantidade de cupons cancelados | N | |
| 9 | Número do caixa | N | |
| 10 | Número do mapa resumo | N | mesmo número para todas as reduções do dia |
| 11 | Grande total anterior | Decimal(2) | |
| 12 | Grande total atual | Decimal(2) | |
| 13 | Código da observação | N | |
| 14 | Observação | C | |

### 4010 – Redução Z – Situações tributárias (filho do 4000)
`|4010|situação (T=Tributado ICMS, S=Tributado ISSQN, F=ST, I=Isento ICMS, IS=Isento ISSQN, N=Não incid. ICMS, NS=Não incid. ISSQN, AT=Acréscimo ICMS, AS=Acréscimo ISSQN, Can-T=Cancelamento ICMS, Can-S=Cancelamento ISSQN, DT=Desconto ICMS, DS=Desconto ISSQN)|valor da operação (Dec2; não p/ acréscimos)|alíquota (Dec2)|valor do imposto (Dec2; só T, S, AT, AS)|`

### 4015 – Redução Z – Situações tributárias – Detalhamento (filho do 4000)
`|4015|código do acumulador|CFOP|valor do detalhamento (Dec2)|valor do imposto (Dec2)|`

### 4020 – Redução Z – Impostos (filho do 4000; não usar p/ 1-ICMS e 3-ISS)
`|4020|código do imposto|valor contábil|base de cálculo|alíquota|valor do imposto|isentos|outros|código do acumulador|CFOP|`

### 4030 – Redução Z – Estoque (filho do 4000; só se não detalhar cupons em 4700/4720)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `4030` |
| 2 | Código do produto | C | |
| 3 | Quantidade | Decimal(3) | |
| 4 | Quantidade cancelada | Decimal(3) | |
| 5 | Unidade de medida comercializada | C | |
| 6 | Valor unitário | Decimal(2) | |
| 7 | Valor total bruto | Decimal(2) | |
| 8 | Valor de descontos sobre o cupom | Decimal(2) | proporcional |
| 9 | Valor de cancelamentos | Decimal(2) | |
| 10 | Valor líquido | Decimal(2) | |
| 11 | Situação tributária | C | mesma tabela do 4010 |
| 12 | CFOP | | |
| 13 | CST ICMS | | tabela CONFAZ |
| 14–16 | ICMS – base, alíquota, valor | Decimal(2) | |
| 17–19 | PIS – base (2), alíquota (4), valor (2) | Decimal | |
| 20–22 | COFINS – base (2), alíquota (4), valor (2) | Decimal | |
| 23 | DF – Valor de acréscimos | Decimal(2) | DF com livro eletrônico |
| 24 | Valor de isentos de ICMS | Decimal(2) | |
| 25 | Valor não incidência de ICMS | Decimal(2) | |
| 26 | DF – Valor adquirido com SUBTRI | Decimal(2) | |
| 27 | DF – Valor do ISSQN | Decimal(2) | |
| 28 | PIS – CST | N | |
| 29 | COFINS – CST | N | |
| 30 | Código do bico | N | combustíveis |
| 31–33 | PIS por unidade de medida: quantidade (3), valor unidade (4), valor (2) | Decimal | |
| 34–36 | COFINS por unidade de medida: quantidade (3), valor unidade (4), valor (2) | Decimal | |
| 37 | PIS – Natureza da receita | N | |
| 38 | COFINS – Natureza da receita | N | |
| 39 | Exclusão cooperativa | Decimal(2) | |
| 40 | Código do tanque | N | |
| 41 | PIS/COFINS – % redução na BC | Decimal(2) | |
| 42 | Código de recolhimento PIS | N | |
| 43 | Código de recolhimento COFINS | N | |
| 44 | Identificador | C | máx. 60 |

### 4040 – Redução Z – Informações municipais (filho do 4000; com ISSQN)
`|4040|código do acumulador|código da tabela municipal|código do item|descrição livre|`

### 4060 – Redução Z – INSS receita bruta por atividade (filho do 4000)
`|4060|código de atividade INSS|receita bruta|receita bruta total|desconto|`

### 4110 / 4120 / 4130 / 4140 / 4150 – Redução Z – Informações estaduais (filhos do 4000)
- 4110 DF: `|4110|código do item da TARE/decreto|valor contábil do item|diferencial de alíquota|valor do imposto|`
- 4120 MG: `|4120|isentas|não tributadas|parcela de BC reduzida|diferidas|suspensas|ST|outras|`
- 4130 MT: `|4130|código do detalhamento de isentas|valor|`
- 4140 RS: `|4140|anexo (05A/05B)|código do detalhamento|valor|código do acumulador|CFOP|`
- 4150 SP: `|4150|tipo de crédito acumulado|valor da saída|base de cálculo|valor ICMS|`

### 4300 – Redução Z – Lançamentos contábeis (filho do 4000)
`|4300|data|conta débito|conta crédito|valor|código do histórico|usuário|código da filial|` (exceto os ligados ao pagamento das parcelas do cupom, que vão no 5410). *Obs.: manual mostra valor fixo "3300" por erro de digitação.*
#### 4310 – Centro de custos (filho do 4300) — `|4310|CC débito|CC crédito|valor do rateio|`
#### 4330 – DFC (filho do 4300) — `|4330|código do item DFC|valor|`

### 4700 – Redução Z – Cupons fiscais (filho do 4000; obrigatório se a empresa detalha cupons)
`|4700|número do cupom CCF (N)|inscrição do cliente (C)|valor dos produtos e serviços (Dec2)|descontos sobre o cupom (Dec2)|valor líquido (Dec)|situação (0=Regular, 1=Extemporâneo, 2=Cancelado)|COO (N)|valor do acréscimo (Dec2)|`

#### 4710 – Cupons fiscais – Estoque/itens (filho do 4700)
Mesmos 44 campos do 4030 (código do produto conforme 0100; quantidade; cancelada; unidade; unitário; bruto; descontos; cancelamentos; líquido; situação tributária; CFOP; CST ICMS; ICMS/PIS/COFINS base-alíquota-valor; acréscimos; isentos; não incidência; DF subtri/ISSQN; CST PIS/COFINS; bico; PIS/COFINS por unidade; natureza da receita; exclusão cooperativa; tanque; códigos de recolhimento; % redução; identificador).

#### 4720 – Cupons fiscais – Parcelas (filho do 4700; obrigatório se regime de caixa)
`|4720|vencimento (D)|valor (Dec2)|número do título/parcela (C)|`

#### 4750 – Cupons fiscais – DF – Situações tributárias (filho do 4700; DF com livro eletrônico)
`|4750|situação tributária (T/S/F/I/IS/N/NS/AT/AS/Can-T/Can-S/DT/DS)|valor da operação|alíquota|valor do imposto|`

#### 4760 – Cupons fiscais – INSS receita bruta por atividade (filho do 4700)
`|4760|código de atividade INSS|receita bruta|receita bruta total|desconto|`

## 4800 – Resumo de movimento diário – Modelo 18
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `4800` |
| 2 | Agência | N | |
| 3 | Código do modelo do documento fiscal (situação) | N | 00 Regular, 01 Extemporâneo regular, 02 Cancelado, 03 Extemporâneo cancelado, 06 Complementar, 07 Extemporâneo complementar, 08 Regime especial/norma específica |
| 4 | Número | N | |
| 5 | Série | C | |
| 6 | Data de emissão | D | |
| 7 | Subsérie | N | |
| 8 | Valor total | Decimal(2) | |
| 9 | Descontos | Decimal(2) | |

### 4810 – RMD modelo 18 – Bilhetes (filho do 4800)
`|4810|espécie|número do documento|número do documento final|UF destino (sigla)|código do acumulador|CST|CFOP|valor total (Dec2)|valor desconto (Dec2)|CST PIS/COFINS|natureza da receita|valor serviço/itens (Dec2)|base de cálculo (Dec2)|alíquota PIS (Dec2)|alíquota COFINS (Dec2)|observação interesse do fisco|observação interesse do contribuinte|`
#### 4820 – Bilhetes – Imposto (filho do 4810)
`|4820|código do imposto|valor contábil|base de cálculo|alíquota|valor do imposto|isentas|outros|`
#### 4830 – Bilhetes – Municípios de origem (filho do 4810)
`|4830|código do município|valor total|desconto|seguro|outras despesas|BC ICMS|alíquota|valor ICMS|`
#### 4840 – Bilhetes – Documentos cancelados (filho do 4810)
`|4840|número do documento cancelado|`
#### 4850 – Bilhetes – Lançamento contábil (filho do 4810)
`|4850|data|conta débito|conta crédito|valor|código do histórico|descrição do histórico|usuário|código da filial|`

---
# BAIXAS DE PARCELAS (financeiro → sistema contábil)

## 5100 – Recebimentos/pagamentos – Notas fiscais de entrada (baixa de contas a pagar)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `5100` |
| 2 | Código da espécie da nota | N | |
| 3 | Série da nota | C | |
| 4 | Subsérie da nota | N | |
| 5 | Número do documento | N | |
| 6 | Data de vencimento da parcela | D | |
| 7 | Data do pagamento | D | |
| 8 | Valor recebido/pago (total) | Decimal(2) | |
| 9 | Valor juros | Decimal(2) | |
| 10 | Valor multa | Decimal(2) | |
| 11 | Valor desconto | Decimal(2) | |
| 12 | Valor devolução | Decimal(2) | |
| 13 | Valor PIS | Decimal(2) | (retido) |
| 14 | Valor COFINS | Decimal(2) | |
| 15 | Valor CSOC (CSLL) | Decimal(2) | |
| 16 | Valor CRF | Decimal(2) | |
| 17 | Valor IRRF | Decimal(2) | |
| 18 | Valor do IRRFP | Decimal(2) | |
| 19 | Valor outras | Decimal(2) | |
| 20 | CNPJ do fornecedor | C | |
| 21 | Segmento | N | segmento da baixa |
| 22 | Histórico de pagamento | C | máx. 200 |
| 23 | Número do título/parcela | C | |

### 5110 – Baixa NF de entrada – Lançamentos contábeis (filho do 5100)
`|5110|data do lançamento|conta débito|conta crédito|valor|código do histórico|descrição do histórico|usuário|código da filial|`
#### 5120 – Centro de custos (filho do 5110) — `|5120|CC débito|CC crédito|valor do rateio|`
#### 5130 – DFC (filho do 5110) — `|5130|código do item DFC|valor|`

## 5200 – Recebimentos – Notas fiscais de saída (baixa de contas a receber)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `5200` |
| 2 | Código da espécie da nota | N | |
| 3 | Série da nota | C | |
| 4 | Subsérie da nota | N | |
| 5 | Número do documento | N | |
| 6 | Data de vencimento da parcela | D | |
| 7 | Data do pagamento (recebimento) | D | |
| 8 | Valor recebido (total) | Decimal(2) | |
| 9 | Valor juros | Decimal(2) | |
| 10 | Valor multa | Decimal(2) | |
| 11 | Valor desconto | Decimal(2) | |
| 12 | Valor devolução | Decimal(2) | |
| 13 | Valor PIS | Decimal(2) | |
| 14 | Valor COFINS | Decimal(2) | |
| 15 | Valor CSOC | Decimal(2) | |
| 16 | Valor IRRF | Decimal(2) | |
| 17 | Valor do PIS da COSIRF | Decimal(2) | |
| 18 | Valor da COFINS da COSIRF | Decimal(2) | |
| 19 | Valor da CSOC da COSIRF | Decimal(2) | |
| 20 | Valor do IRPJ da COSIRF | Decimal(2) | |
| 21 | Valor do IRRFP | Decimal(2) | |
| 22 | Valor outras | Decimal(2) | |
| 23 | Segmento | N | |
| 24 | Histórico de recebimento | C | máx. 200 |
| 25 | Número do título/parcela | C | |

### 5210 – Baixa NF de saída – Lançamentos contábeis (filho do 5200) — mesmo leiaute do 5110.
#### 5220 – Centro de custos (filho do 5210) · 5230 – DFC (filho do 5210)

## 5300 – Recebimentos – Notas fiscais de serviço
Mesmo leiaute do 5200 (25 campos; subsérie aqui é C).
> **Testado em 06/12/2026 (empresa 9900).** 25 campos confirmados.
> - **A subsérie deve ser a mesma gravada na nota 3000.** Nota sem subsérie → 5300 com subsérie vazia. Com
>   `0` dá "Não existe a nota para este pagamento"; no 5200 era o contrário.
> - Campo 8 = valor líquido recebido.
> - Os campos 13–16 (PIS, COFINS, CSLL, IRRF retidos) são aceitos, mas **não** abatem a apuração. Só o
>   3020 da nota abate, pelo valor integral e na competência da nota.
### 5310 – Lançamentos contábeis (filho do 5300) — mesmo leiaute do 5110.
#### 5320 – Centro de custos (filho do 5310) · 5330 – DFC (filho do 5310)

## 5400 – Recebimentos – Cupons fiscais (ECF)
`|5400|nº de série da máquina ECF (C)|contador de reinício (N)|contador de redução Z (N)|número do cupom fiscal (N)|data de vencimento da parcela (D)|data do pagamento (D)|valor recebido (Dec2)|desconto concedido (Dec2)|juros (Dec2)|multa (Dec2)|valor desconto (Dec2)|código do acumulador da receita (N)|valor outras (Dec2)|histórico de recebimento (máx. 200)|número do título/parcela (C)|`
### 5410 – Lançamentos contábeis (filho do 5400) — mesmo leiaute do 5110. 5420 C. custos · 5430 DFC (filhos do 5410).

## 5500 – Recebimentos – Cupom fiscal eletrônico (CF-e SAT)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `5500` |
| 2 | Número de série SAT | N | |
| 3 | Número do CF-e | N | |
| 4 | Data de vencimento da parcela | D | |
| 5 | Data do pagamento | D | |
| 6 | Valor recebido (total) | Decimal(2) | |
| 7 | Valor juros | Decimal(2) | |
| 8 | Valor multa | Decimal(2) | |
| 9 | Valor outras | Decimal(2) | |
| 10 | Valor desconto | Decimal(2) | |
| 11 | Valor devolução | Decimal(2) | |
| 12 | Acumulador do pagamento | N | |
| 13 | Histórico de recebimento | C | máx. 200 |
| 14 | Número do título/parcela | C | |
### 5510 – Lançamentos contábeis (filho do 5500) — mesmo leiaute do 5110. 5520 C. custos · 5530 DFC (filhos do 5510).

## 5700 – Recebimentos de contratos imobiliários
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `5700` |
| 2 | Número | C | número do contrato imobiliário |
| 3 | Inscrição do cliente | C | CNPJ, CPF, CEI, Outros ou CAEPF |
| 4 | Inscrição estadual do cliente | C | |
| 5 | Inscrição municipal do cliente | C | |
| 6 | Empreendimento | C | código do empreendimento (0500) |
| 7 | Data de vencimento da parcela | D | |
| 8 | Data do pagamento da parcela | D | |
| 9 | Valor recebido (total) | Decimal | |
| 10 | Valor da correção | Decimal | |
| 11 | Valor juros | Decimal | |
| 12 | Valor multa | Decimal | |
| 13 | Valor do desconto | Decimal | |
| 14 | Base do PIS | Decimal | |
| 15 | Base da COFINS | Decimal | |
### 5710 – Lançamentos contábeis (filho do 5700) — mesmo leiaute do 5110.

---
# CONTABILIDADE – LANÇAMENTOS AVULSOS ★ (registro principal para o ERP)

## 6000 – Lançamentos em lote (cabeçalho do lote)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `6000` |
| 2 | **Tipo do lançamento** | C | **D** = um débito p/ vários créditos; **C** = um crédito p/ vários débitos; **X** = um débito p/ um crédito; **V** = vários débitos p/ vários créditos |
| 3 | Código do lançamento padrão | N | só se vinculado a um lançamento padrão |
| 4 | Localizador | C | |
| 5 | RTT do FCONT | C | só se a empresa gera FCONT (legado) |

## 6100 – Lançamentos em lote – Lançamentos (filho do 6000; uma linha por partida)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `6100` |
| 2 | Data do lançamento | D | dd/mm/aaaa |
| 3 | Conta contábil a débito | N | **código reduzido** da conta (0200 campo 2); vazio quando a linha é só de crédito (lotes D/C/V) |
| 4 | Conta contábil a crédito | N | código reduzido; vazio quando só débito |
| 5 | Valor do lançamento | Decimal(2) | |
| 6 | Código do histórico contábil | N | conforme 0220 |
| 7 | Descrição do histórico contábil | C | se houver código, só o complemento |
| 8 | Usuário | C | vazio = usuário que importa |
| 9 | Código da filial | N | se empresa filial: código da filial no módulo de Contabilidade |
| 10 | Lançamentos de SCP | N | código da SCP |

### 6110 – Lançamentos em lote – Centro de custos (filho do 6100)
`|6110|centro de custos a débito (N)|centro de custos a crédito|valor do rateio (Dec2)|`

### 6130 – Lançamentos em lote – DFC (filho do 6100)
`|6130|código do item na estrutura do DFC (N; método direto/indireto)|valor (Dec2)|`

### 6140 – Lançamentos em lote – LCDPR (filho do 6100; produtor rural)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `6140` (o manual mostra "6130" no campo Valor – erro de digitação) |
| 2 | Tipo do lançamento | N | 1=Receita da atividade rural, 2=Despesas de custeio e investimentos, 3=Receita de produtos entregues no ano referente a adiantamentos |
| 3 | Nº documento | C | máx. 100 |
| 4 | Tipo de documento | N | 1=Nota fiscal, 2=Fatura, 3=Recibo, 4=Contrato, 5=Folha de pagamento, 6=Outros |
| 5 | Participante | N | código do participante |
| 6 | Imóvel rural | N | código, máx. 3 caracteres |
| 7 | Natureza do lançamento | C | D=Devedor, C=Credor (não aparece na tela) |

---
# CONTRATOS IMOBILIÁRIOS

## 7100 – Contratos imobiliários
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7100` |
| 2 | Número | C | número do contrato |
| 3 | Inscrição do cliente | C | |
| 4 | Inscrição estadual do cliente | C | |
| 5 | Inscrição municipal do cliente | C | |
| 6 | Data da operação | D | |
| 7 | Valor da venda | Decimal | |
| 8 | Operação | C | 01 À vista unidade concluída, 02 A prazo unidade concluída, 03 À vista unidade em construção, 04 A prazo unidade em construção, 05 Outras |
| 9 | Empreendimento | N | código do empreendimento vendido |
| 10 | Informações complementares | C | |
| 11 | Calcular correção monetária | C | S/N |
| 12 | Índice | C | código do índice de correção |
| 13 | Valor do contrato em índice | N | |
| 14 | Calcular juros | C | S/N |
| 15 | Forma de cálculo | C | F=Juro fixo, I=Conforme índice |
| 16 | Índice | C | só se forma de cálculo = I |
| 17 | Taxa de juros | Decimal | só se forma de cálculo = F |

### 7110 – Contratos imobiliários – Clientes (filho do 7100)
`|7110|inscrição do cliente (CNPJ/CPF/CEI/Outros/CAEPF)|IE|IM|`

### 7120 – Contratos imobiliários – Unidades vendidas (filho do 7100)
`|7120|código da(s) unidade(s) (N)|valor de venda da unidade (N)|`

### 7150 – Parcelas de contratos imobiliários (filho do 7100)
`|7150|vencimento (D)|valor da parcela (Decimal)|`

### 7170 – Contratos imobiliários – Lançamentos contábeis (filho do 7100)
`|7170|data|conta débito (N)|conta crédito (N)|valor (Dec)|código histórico (0220)|descrição/complemento|usuário|código da filial|`

## 7180 – Renegociação de contrato imobiliário (filho do 7100)
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7180` |
| 2 | Identificação do contrato | C | número do contrato renegociado |
| 3 | Inscrição do cliente | C | |
| 4 | IE do cliente | C | |
| 5 | IM do cliente | C | |
| 6 | Data da operação | D | |
| 7 | Valor da venda | Decimal(2) | |
| 8 | Informações complementares | C | |
| 9 | Calcular correção monetária | C | S/N |
| 10 | Índice | C | |
| 11 | Valor do contrato em índice | N | |
| 12 | Calcular juros | C | S/N |
| 13 | Forma de cálculo | C | F/I |
| 14 | Índice | C | se I |
| 15 | Taxa de juros | Decimal(2) | se F |

### 7181 – Renegociação – Clientes (filho do 7180)
`|7181|código da unidade imobiliária (C)|IE do cliente|IM do cliente|`

### 7182 – Renegociação – Unidades vendidas (filho do 7180)
`|7182|código da unidade (N)|valor da venda da unidade (Dec2)|`

### 7183 – Renegociação – Parcelas (filho do 7180)
`|7183|vencimento (D)|valor da parcela (Dec2)|`

### 7184 – Renegociação – Lançamentos contábeis (filho do 7180)
Mesmo leiaute do 7170 (valor Dec2): `|7184|data|conta débito|conta crédito|valor|cód. histórico|descrição|usuário|filial|`

## 7200 – Lançamentos de custo orçado
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7200` |
| 2 | Código do lançamento de custo orçado | N | conforme módulo de Escrita Fiscal |
| 3 | Empreendimento | N | empreendimento do ajuste |
| 4 | Data | D | data do lançamento de ajuste |
| 5 | Valor do custo total | Decimal | |
| 6 | Valor de exclusão | Decimal | não pode ser maior que o custo total |
| 7 | Percentual de aproveitamento | Decimal | ≤ 100 |

### 7220 – Custo orçado – Unidades (filho do 7200)
`|7220|código da unidade (N)|custo total (Dec)|exclusões (Dec)|` — a soma das unidades deve bater com o 7200.

### 7270 – Custo orçado – Lançamento contábil (filho do 7200)
Mesmo leiaute do 7170.

## 7300 – Lançamentos de custo incorrido
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7300` |
| 2 | Código do lançamento de custo incorrido | N | conforme Escrita Fiscal |
| 3 | Empreendimento | N | |
| 4 | Inscrição do fornecedor | C | CNPJ/CPF/CEI/Outros/CAEPF |
| 5 | IE do fornecedor | C | |
| 6 | IM do fornecedor | C | |
| 7 | Documento | N | documento do custo incorrido |
| 8 | Data | D | data do ajuste |
| 9 | Valor do custo total | N (valor) | |
| 10 | Valor de exclusão | N (valor) | |

### 7320 – Custo incorrido – Unidades (filho do 7300)
`|7320|código da unidade (N)|custo total|exclusões|` — soma deve bater com o 7300.

### 7370 – Custo incorrido – Lançamento contábil (filho do 7300)
Mesmo leiaute do 7170.

---
# INDUSTRIALIZAÇÃO PRÓPRIA (controle de produção)

## 7500 – Ordem de produção
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7500` |
| 2 | Data | D | |
| 3 | Número da ordem de produção | C | |
| 4 | Produto a produzir | C | código do produto (0100) |
| 5 | Quantidade | Decimal(6) | |
| 6 | Previsão de conclusão | D | |
| 7 | Identificador do produto a produzir | C | máx. 60 |

### 7510 – Ordem de produção – Componentes (filho do 7500)
`|7510|código do produto componente (C)|quantidade (Dec6)|identificador do componente (C, máx. 60)|`

## 7600 – Conclusão da ordem de produção
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7600` |
| 2 | Número da ordem de produção | C | só se parâmetro "Com ordem de produção" |
| 3 | Produto produzido | C | só se parâmetro "Sem ordem de produção" |
| 4 | Data | D | |
| 5 | Conclusão | C | T=Total, P=Parcial (só com ordem de produção) |
| 6 | Quantidade | Decimal(6) | |
| 7 | Valor unitário | Decimal(6) | |
| 8 | Identificador do produto produzido | C | máx. 60 |

### 7610 – Conclusão da ordem de produção – Contabilidade (filho do 7600)
`|7610|conta débito (reduzido)|conta crédito (reduzido)|valor (Dec2)|cód. histórico (0220)|descrição/complemento|usuário|código da filial|` (sem campo data)

#### 7611 – Centro de custos (filho do 7610)
`|7611|CC débito (N)|CC crédito (N)|valor do rateio (Dec6)|`

#### 7612 – DFC (filho do 7610)
`|7612|código do item DFC (N)|valor (Dec2)|`

### 7620 – Conclusão – Componentes consumidos (filho do 7600)
`|7620|código do produto componente (C)|quantidade (Dec6)|valor unitário (Dec6)|valor total (Dec2)|data de saída (D)|identificador do componente (C, máx. 60)|`

#### 7630 – Contabilidade dos componentes (filho do 7620) — mesmo leiaute do 7610
#### 7631 – Centro de custos (filho do 7630) — mesmo leiaute do 7611 (o manual mostra "7630" no Valor – erro)
#### 7632 – DFC (filho do 7630) — mesmo leiaute do 7612

## 7700 – Industrialização por terceiros
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7700` |
| 2 | Data | D | |
| 3 | Produto produzido | C | |
| 4 | Quantidade produzida | Decimal(6) | |
| 5 | Identificador do produto produzido | C | máx. 60 |

### 7710 – Industrialização por terceiros – Componentes (filho do 7700)
`|7710|código do produto componente (C)|quantidade (Dec6)|valor unitário (Dec6)|valor total (Dec2)|data de saída (D)|identificador do componente (C, máx. 60)|`

> Observação: o 7950 cita "Registros 7800/7900" (desmontagem), mas o tópico da ajuda nesta versão (10.6A-11) não traz o leiaute desses registros.

## 7950 – Correção de apontamento
| Nº | Campo | Tipo | Observação |
|---|---|---|---|
| 1 | Identificação | C | Fixo `7950` |
| 2 | Data da correção | D | |
| 3 | Tipo de correção | C | 1 = produção/consumo (7500/7600); 3 = desmontagem/consumo (7800/7900) |
| 4 | Código da conclusão | C | número da ordem de produção/desmontagem |
| 5 | Código da conclusão | N | sequencial da conclusão; só se a empresa **não** controla ordem de produção/desmontagem |

### 7951 – Correção de apontamento – Ajustes (filho do 7950)
`|7951|código do produto (C)|ajuste positivo (Dec6)|ajuste negativo (Dec6)|identificador do componente (C, máx. 60)|`

#### 7952 – Ajustes – Contabilidade (filho do 7951) — mesmo leiaute do 7610
#### 7953 – Centro de custos (filho do 7952) — `|7953|CC débito|CC crédito|valor do rateio (Dec6)|`
#### 7954 – DFC (filho do 7952) — `|7954|código do item DFC|valor (Dec2)|`

---
*Fim do tópico "Importação Padrão – Leiaute com separador" (módulo de Contabilidade 10.6A-11, ajuda local). Transcrição feita só por leitura de tela.*
