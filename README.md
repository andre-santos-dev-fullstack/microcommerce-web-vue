# MicroCommerce Web (Vue 3)

Painel administrativo para testar e demonstrar o
[MicroCommerce Lite](https://github.com/andre-santos-dev-fullstack/microcommerce-observability),
backend de microserviços em .NET: catálogo, pedidos, notificações e saúde dos serviços.

> Em construção. Concluídas: Etapa 0 (backend analisado em
> [docs/analise-backend.md](docs/analise-backend.md)), Etapa 1 (layout e design system), Etapa 2
> (catálogo), Etapa 3 (pedidos), Etapa 4 (acompanhamento do pedido), Etapa 5 (dashboard) e Etapa 6
> (notificações e integrações). Em desenvolvimento, a vitrine dos componentes fica em
> http://localhost:5173/dev/ui.

## Telas

### Dashboard (`/`)

Totais de produtos e pedidos, pedidos criados e cancelados, últimos pedidos, produtos com estoque
baixo e status dos serviços, tudo com dados reais. Cada bloco carrega e falha sozinho: com o
Catalog fora, os pedidos continuam aparecendo.

- **Totais:** as APIs não informam contagem, então o painel lê as listagens inteiras (páginas de
  100, uma por vez, até 1.000 registros de cada). Acima disso, o total aparece como mínimo ("1.000+").
- **Pendentes/concluídos:** não existem no domínio. Os indicadores são os status reais, Criado e
  Cancelado.
- **Status dos serviços:** health check do Gateway e de cada serviço, e o RabbitMQ como sinal
  indireto (readiness do Notification Service, cujo único check essencial é a conexão com o
  broker). Serviço que não responde aparece como indisponível; sem como avaliar, como desconhecido.

### Catálogo (`/catalog`, `/catalog/:id`)

Listagem paginada, cadastro, edição (nome, descrição e preço), ajuste de estoque, consulta de
disponibilidade e exclusão com confirmação. Estoque igual ou abaixo de 5 é destacado como baixo.

Adaptações ao contrato do Catalog Service:

- **Paginação sem total.** A API devolve só o array. O painel mostra anterior/próxima e, quando a
  página vem cheia, pergunta pelo primeiro registro da página seguinte para saber se ela existe.
- **Busca local.** A API não filtra por nome; a busca vale para a página carregada.
- **Estoque separado.** `PUT /api/products/{id}` não altera estoque; o ajuste usa
  `PUT /api/products/{id}/stock`, que substitui a quantidade (não soma).
- **Disponibilidade** consulta o mesmo endpoint que o Order Service usa ao validar um pedido, e não
  reserva nada.

### Pedidos (`/orders`, `/orders/:id`)

Listagem paginada (mais recentes primeiro), consulta por ID, criação com seleção de produtos e
quantidades, detalhe com itens e total, e cancelamento com confirmação.

- **Criação:** o seletor carrega o catálogo inteiro (páginas de 100, uma por vez) e mostra preço e
  estoque de cada produto. Quantidade acima do estoque gera um aviso, mas não bloqueia: a decisão é
  do Order Service, e a recusa (422) aparece com os motivos que ele devolve. Se o Catalog estiver
  fora, o Order responde 503 e o painel mostra a mensagem dele.
- **Total estimado:** o preço final vem do catálogo no momento da criação; o painel só estima.
- **Status:** o domínio só tem `Created` e `Cancelled`. O filtro por status vale para a página
  carregada (a API não filtra).
- **Consulta por ID:** a API exige o ID completo; o resumo de 8 caracteres só é resolvido entre os
  pedidos da página atual.
- **Cancelamento:** não publica evento nem mexe em estoque (o pedido nunca reservou estoque).

### Acompanhamento do pedido (`/orders/:id`)

O detalhe do pedido mostra quatro etapas, cada uma com o estado e a fonte da informação. O backend
não guarda histórico de eventos, então nenhuma etapa aparece como concluída sem confirmação:

| Etapa                  | Confirmado quando                                         | Fonte                                  |
| ---------------------- | --------------------------------------------------------- | -------------------------------------- |
| Pedido criado          | o pedido existe                                           | Order Service                          |
| Estoque validado       | o pedido existe (só é gravado após validar no Catalog)    | regra da criação; não há reserva       |
| Evento publicado       | a notificação do pedido existe                            | Notification Service                   |
| Notificação processada | `/api/notifications` tem um registro com o `orderId`      | Notification Service                   |

Sem confirmação, a etapa mostra o que se sabe: **sinal indireto** (outbox do Order Service em dia,
um sinal geral do serviço), **atenção** (eventos represados no outbox há mais de 30 s),
**aguardando** (dentro do tempo esperado) ou **sem confirmação** (não há como saber, por exemplo
porque o registro de notificações, em memória, se perdeu num reinício).

- **Polling:** a cada `VITE_ORDER_POLLING_INTERVAL_MS` (padrão 5 s), com consultas em sequência e
  sem sobreposição. Pode ser pausado. Para sozinho quando todas as etapas são confirmadas, ao sair
  da tela (requisições em andamento são canceladas) e enquanto a aba do navegador está oculta.
- **Relógio:** a idade do pedido é calculada com o relógio do Order Service (cabeçalho `Date` do
  health check), não o do navegador, porque containers e VMs podem estar com a hora diferente.

### Notificações (`/notifications`)

Lista as notificações processadas pelo Notification Service (`GET /api/notifications`, 20, 50 ou 100
mais recentes), com assunto, destinatário, pedido (link para o acompanhamento), total, data e
correlation ID.

- O endpoint existe só no próprio serviço, fora do Gateway e sem CORS: o painel o acessa pelo proxy
  do Vite (`/_services/notification`).
- O registro é em memória e por instância: some quando o serviço reinicia. A tela diz isso; nada é
  simulado nem completado pelo painel.

### Integrações (`/integrations`)

Estado do API Gateway, dos três serviços e do RabbitMQ, atualizado a cada 30 s (pausável; para com a
aba oculta e ao sair da tela).

- **Fluxo de um pedido:** diagrama com a requisição síncrona (Painel → Gateway → Order → Catalog) e o
  evento assíncrono (Order → RabbitMQ → Notification), cada nó com o estado atual.
- **Sondas por serviço:** `/health/live` (processo), `/health/ready` (dependências essenciais) e
  `/health` (todos os checks), com o que cada uma verifica naquele serviço e o HTTP devolvido. O
  Gateway não tem checks: uma sonda basta, e ela não diz nada sobre os serviços atrás dele.
- **Estados:** saudável (`Healthy`), degradado (`Degraded`, ex.: outbox atrasado), indisponível
  (`Unhealthy` ou sem conexão) e desconhecido (sem resposta interpretável).
- **RabbitMQ:** sinal indireto, sempre marcado como tal. Vem da readiness do Notification Service,
  cujo único check essencial é a conexão com o broker, e cai para degradado se o outbox do Order tem
  eventos represados. Com o Notification fora, fica desconhecido; nunca é deduzido do Gateway.

## Design system

Tokens em [`src/assets/styles/_tokens.scss`](src/assets/styles/_tokens.scss), único lugar com
valores literais de estilo: coral como cor principal, teal como secundária, neutros e tons
semânticos (pares fundo/texto com contraste AA). O Bootstrap é compilado com esses tokens
([`_theme.scss`](src/assets/styles/_theme.scss)), e os componentes leem os mesmos valores via
`@use '@/assets/styles/tokens'`.

Componentes comuns em `src/components`: `AppSidebar`, `AppTopbar`, `AppBreadcrumb`,
`AppDataTable`, `AppModal`, `AppConfirmDialog`, `AppToast` (com a store `toast`), `AppLoading`,
`AppStatusBadge` (status do pedido e saúde do serviço), `AppEmptyState` e `AppButton`.

## Tecnologias

Vue 3 (Composition API, `<script setup>`), TypeScript, Vite, Pinia, Vue Router, Axios, Bootstrap 5,
SCSS, Lucide Icons, ESLint e Prettier.

## Como executar

Pré-requisitos: Node.js 22.18+ ou 24.12+ e o MicroCommerce Lite rodando (`docker compose up -d` ou
`dotnet run` em cada serviço).

```bash
npm install
npm run dev
```

Abra http://localhost:5173. A porta é fixa: é a origem liberada no CORS do API Gateway.

| Script                  | O que faz                                  |
| ----------------------- | ------------------------------------------ |
| `npm run dev`           | Servidor de desenvolvimento                |
| `npm run build`         | Checagem de tipos e build de produção      |
| `npm run preview`       | Serve o build (também na porta 5173)       |
| `npm run lint`          | ESLint                                     |
| `npm run format:check`  | Prettier                                   |

## Configuração

Variáveis em `.env` (padrões para o backend local) e documentadas em [.env.example](.env.example).
Para mudar só na sua máquina, crie `.env.local`.

| Variável                         | Padrão                  | Uso                                         |
| -------------------------------- | ----------------------- | ------------------------------------------- |
| `VITE_API_BASE_URL`              | `http://localhost:5000` | API Gateway (produtos e pedidos)            |
| `VITE_ORDER_POLLING_INTERVAL_MS` | `5000`                  | Atualização do acompanhamento do pedido     |
| `CATALOG_SERVICE_URL`            | `http://localhost:5001` | Proxy do Vite para health check             |
| `ORDER_SERVICE_URL`              | `http://localhost:5002` | Proxy do Vite para health check             |
| `NOTIFICATION_SERVICE_URL`       | `http://localhost:5003` | Proxy do Vite para health check e notificações |

Health checks e notificações não passam pelo Gateway, e os serviços não têm CORS; por isso o Vite
os repassa em `/_services/<serviço>`. Detalhes em [docs/analise-backend.md](docs/analise-backend.md).

Se a porta 5173 estiver ocupada, o painel pode rodar em outra passando também o Gateway pelo proxy
(fora do CORS dele). Em `.env.local`:

```
GATEWAY_PROXY_URL=http://localhost:5000
VITE_API_BASE_URL=/_services/gateway
```

e então `npx vite --port 5180`.

## Licença

[MIT](LICENSE)
