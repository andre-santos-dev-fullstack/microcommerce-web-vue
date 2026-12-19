# MicroCommerce Web (Vue 3)

Painel administrativo para testar e demonstrar o
[MicroCommerce Lite](https://github.com/andre-santos-dev-fullstack/microcommerce-observability),
backend de microserviços em .NET: catálogo, pedidos, acompanhamento do fluxo assíncrono,
notificações e saúde dos serviços.

![Dashboard](docs/screenshots/dashboard.png)

## Objetivo

Dar uma interface ao MicroCommerce para exercitar os serviços e mostrar a arquitetura funcionando,
por exemplo numa entrevista técnica: criar um pedido, ver o Order validar no Catalog, o evento
passar pelo RabbitMQ e a notificação ser processada, e acompanhar a saúde de cada peça.

Princípio que guia todas as telas: **mostrar só o que o backend confirma**. Onde o backend não dá a
informação (histórico de eventos, total de registros, estado do RabbitMQ), o painel diz isso e
mostra o sinal real disponível, em vez de inventar dados ou presumir sucesso.

## Tecnologias

Vue 3 (Composition API, `<script setup>`), TypeScript, Vite, Pinia, Vue Router, Axios, Bootstrap 5,
SCSS, Lucide Icons, ESLint e Prettier.

## Arquitetura

```
Navegador (painel, localhost:5173)
 ├─ /api/products, /api/orders ──────────────► API Gateway :5000 (CORS) ─► Catalog :5001 / Order :5002
 └─ /_services/<serviço>/... ─► proxy do Vite ─► Catalog, Order, Notification
      (health checks e /api/notifications, que o Gateway não expõe e os serviços não liberam por CORS)
```

```
src/
├── assets/styles/      design system: tokens, tema do Bootstrap, base, listagens
├── components/
│   ├── common/         AppDataTable, AppModal, AppConfirmDialog, AppToast, AppStatusBadge…
│   ├── forms/          FormField, FormInput, FormTextarea, SearchInput
│   └── layout/         AppSidebar, AppTopbar, AppBreadcrumb
├── composables/        usePagedList, usePolling, useLatestRequest
├── config/             variáveis de ambiente, limites do backend, regras do painel, menu
├── layouts/            MainLayout
├── modules/
│   ├── dashboard/      indicadores e painéis
│   ├── catalog/        produtos e estoque
│   ├── orders/         pedidos e acompanhamento
│   ├── notifications/  notificações processadas
│   └── integrations/   saúde dos serviços e fluxo
├── router/
├── services/           Axios, ApiError, paginação, HealthService
├── stores/             toast (Pinia)
├── types/              contratos espelhados dos DTOs do backend
└── utils/              formatação, validação, status
```

Cada módulo tem `services/` (chamadas HTTP), `composables/` (estado e regras da tela),
`components/` e `views/`. Regras do projeto:

- **Nenhuma chamada HTTP em componente.** Views usam composables, que usam os serviços
  (`CatalogService`, `OrderService`, `NotificationService`, `HealthService`).
- **Um tipo de erro.** Os interceptors convertem qualquer falha em `ApiError`, a partir do
  ProblemDetails do ASP.NET: validação (400, erros por campo), recusa (422, motivos), indisponível
  (502/503) e assim por diante. As telas decidem pelo tipo, nunca pelo texto.
- **Requisições canceláveis.** Sair de uma tela cancela o que ela tinha em andamento, e uma resposta
  atrasada nunca sobrescreve uma mais nova (`useLatestRequest`).
- **Sem rajadas.** Leituras de várias páginas e health checks são feitos em sequência.
- **Estado global só onde é global.** A fila de avisos (toasts) é uma store Pinia; o estado de cada
  tela fica no composable dela.

## Telas

### Dashboard (`/`)

Totais de produtos e pedidos, pedidos criados e cancelados, últimos pedidos, produtos com estoque
baixo e status dos serviços, tudo com dados reais. Cada bloco carrega e falha sozinho: com o Catalog
fora, os pedidos continuam aparecendo.

- **Totais:** as APIs não informam contagem, então o painel lê as listagens inteiras (páginas de
  100, uma por vez, até 1.000 registros de cada). Acima disso, o total aparece como mínimo
  ("1.000+").
- **Pendentes/concluídos:** não existem no domínio. Os indicadores são os status reais, Criado e
  Cancelado.
- **Status dos serviços:** o mesmo levantamento da tela de integrações, em versão resumida.

### Catálogo (`/catalog`, `/catalog/:id`)

![Catálogo](docs/screenshots/catalogo.png)

Listagem paginada, cadastro, edição (nome, descrição e preço), ajuste de estoque, consulta de
disponibilidade e exclusão com confirmação. Estoque igual ou abaixo de 5 é destacado como baixo.

- **Paginação sem total.** A API devolve só o array. O painel mostra anterior/próxima e, quando a
  página vem cheia, pergunta pelo primeiro registro da página seguinte para saber se ela existe.
- **Busca local.** A API não filtra por nome; a busca vale para a página carregada.
- **Estoque separado.** `PUT /api/products/{id}` não altera estoque; o ajuste usa
  `PUT /api/products/{id}/stock`, que substitui a quantidade (não soma).
- **Disponibilidade** consulta o mesmo endpoint que o Order Service usa ao validar um pedido, e não
  reserva nada.

![Detalhe do produto](docs/screenshots/produto.png)

### Pedidos (`/orders`)

![Pedidos](docs/screenshots/pedidos.png)

Listagem paginada (mais recentes primeiro), consulta por ID, criação com seleção de produtos e
quantidades, e cancelamento com confirmação.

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

![Acompanhamento do pedido](docs/screenshots/acompanhamento.png)

O detalhe do pedido mostra itens, total, cliente, datas e quatro etapas, cada uma com o estado e a
fonte da informação. O backend não guarda histórico de eventos, então nenhuma etapa aparece como
concluída sem confirmação:

| Etapa                  | Confirmado quando                                      | Fonte                            |
| ---------------------- | ------------------------------------------------------ | -------------------------------- |
| Pedido criado          | o pedido existe                                        | Order Service                    |
| Estoque validado       | o pedido existe (só é gravado após validar no Catalog) | regra da criação; não há reserva |
| Evento publicado       | a notificação do pedido existe                         | Notification Service             |
| Notificação processada | `/api/notifications` tem um registro com o `orderId`   | Notification Service             |

Sem confirmação, a etapa mostra o que se sabe: **sinal indireto** (outbox do Order Service em dia,
um sinal geral do serviço), **atenção** (eventos represados no outbox há mais de 30 s),
**aguardando** (dentro do tempo esperado) ou **sem confirmação** (não há como saber, por exemplo
porque o registro de notificações, em memória, se perdeu num reinício).

- **Polling:** a cada `VITE_ORDER_POLLING_INTERVAL_MS` (padrão 5 s), com consultas em sequência e
  sem sobreposição. Pode ser pausado. Para sozinho quando todas as etapas são confirmadas, ao sair
  da tela (requisições em andamento são canceladas) e enquanto a aba do navegador está oculta.
- **Relógio:** a idade do pedido é calculada com o relógio do Order Service (cabeçalho `Date` do
  health check), não o do navegador, porque containers e VMs podem estar com a hora diferente.
- Sem WebSockets nesta versão.

### Notificações (`/notifications`)

![Notificações](docs/screenshots/notificacoes.png)

Lista as notificações processadas pelo Notification Service (`GET /api/notifications`, 20, 50 ou
100 mais recentes), com assunto, destinatário, pedido (link para o acompanhamento), total, data e
correlation ID.

- O endpoint existe só no próprio serviço, fora do Gateway e sem CORS: o painel o acessa pelo proxy
  do Vite (`/_services/notification`).
- O registro é em memória e por instância: some quando o serviço reinicia. A tela diz isso; nada é
  simulado nem completado pelo painel.

### Integrações (`/integrations`)

![Integrações](docs/screenshots/integracoes.png)

Estado do API Gateway, dos três serviços e do RabbitMQ, atualizado a cada 30 s (pausável; para com
a aba oculta e ao sair da tela).

- **Fluxo de um pedido:** diagrama com a requisição síncrona (Painel → Gateway → Order → Catalog) e
  o evento assíncrono (Order → RabbitMQ → Notification), cada nó com o estado atual.
- **Sondas por serviço:** `/health/live` (processo), `/health/ready` (dependências essenciais) e
  `/health` (todos os checks), com o que cada uma verifica naquele serviço e o HTTP devolvido. O
  Gateway não tem checks: uma sonda basta, e ela não diz nada sobre os serviços atrás dele.
- **Estados:** saudável (`Healthy`), degradado (`Degraded`, ex.: outbox atrasado), indisponível
  (`Unhealthy` ou sem conexão) e desconhecido (sem resposta interpretável).
- **RabbitMQ:** sinal indireto, sempre marcado como tal. Vem da readiness do Notification Service,
  cujo único check essencial é a conexão com o broker, e cai para degradado se o outbox do Order
  tem eventos represados. Com o Notification fora, fica desconhecido; nunca é deduzido do Gateway.

## Integração com o backend

Levantamento completo (portas, endpoints, contratos, status codes, health checks) em
[docs/analise-backend.md](docs/analise-backend.md). Os tipos em
[`src/types/api.ts`](src/types/api.ts) espelham os DTOs do backend; nenhum endpoint ou campo foi
inventado e nenhum microserviço foi alterado.

| Serviço      | Endpoints usados                                                                                   | Caminho                             |
| ------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Catalog      | `GET/POST /api/products`, `GET/PUT/DELETE /api/products/{id}`, `GET …/availability`, `PUT …/stock` | Gateway                             |
| Order        | `GET/POST /api/orders`, `GET /api/orders/{id}`, `POST …/{id}/cancel`                               | Gateway                             |
| Notification | `GET /api/notifications?count=N`                                                                   | proxy do Vite                       |
| Todos        | `/health/live`, `/health/ready`, `/health`                                                         | Gateway direto; serviços pelo proxy |

**Limitações do backend e evoluções sugeridas** (nenhuma implementada aqui):

- Rotas de `/api/notifications` e dos health checks no Gateway, dispensando o proxy do Vite.
- Health check com resposta JSON por check, para mostrar o motivo de um `Unhealthy`.
- Total de registros e filtros (nome, status) nas listagens.
- Histórico de eventos do pedido, ou estado de entrega do outbox por pedido.
- Persistência das notificações (hoje em memória, por instância).

## Configuração

Variáveis em `.env` (padrões para o backend local) e documentadas em
[.env.example](.env.example). Para mudar só na sua máquina, crie `.env.local`.

| Variável                         | Padrão                  | Uso                                              |
| -------------------------------- | ----------------------- | ------------------------------------------------ |
| `VITE_API_BASE_URL`              | `http://localhost:5000` | API Gateway (produtos e pedidos)                 |
| `VITE_ORDER_POLLING_INTERVAL_MS` | `5000`                  | Atualização do acompanhamento do pedido          |
| `CATALOG_SERVICE_URL`            | `http://localhost:5001` | Proxy do Vite para health check                  |
| `ORDER_SERVICE_URL`              | `http://localhost:5002` | Proxy do Vite para health check                  |
| `NOTIFICATION_SERVICE_URL`       | `http://localhost:5003` | Proxy do Vite para health check e notificações   |
| `GATEWAY_PROXY_URL`              | (vazio)                 | Opcional: Gateway também pelo proxy (ver abaixo) |

As variáveis sem `VITE_` ficam só no servidor do Vite e não entram no bundle. Sem o proxy de um
serviço, ele aparece como "desconhecido" nas integrações.

**Porta 5173 ocupada?** O CORS do Gateway só libera `localhost:5173` (e `:3000`). Para rodar em
outra porta, passe o Gateway também pelo proxy, em `.env.local`:

```
GATEWAY_PROXY_URL=http://localhost:5000
VITE_API_BASE_URL=/_services/gateway
```

e então `npx vite --port 5180`.

**Fora do Vite** (build publicado em outro servidor), quem serve o frontend precisa repassar
`/_services/<serviço>` para cada serviço, como o Vite faz em desenvolvimento.

## Como executar

Pré-requisitos: Node.js 22.18+ ou 24.12+ e o MicroCommerce Lite rodando (`docker compose up -d` ou
`dotnet run` em cada serviço).

```bash
npm install
npm run dev
```

Abra http://localhost:5173.

| Script                 | O que faz                             |
| ---------------------- | ------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento           |
| `npm run build`        | Checagem de tipos e build de produção |
| `npm run preview`      | Serve o build (também na porta 5173)  |
| `npm run lint`         | ESLint                                |
| `npm run format:check` | Prettier                              |

Em desenvolvimento, a vitrine dos componentes fica em http://localhost:5173/dev/ui.

## Design system

Tokens em [`src/assets/styles/_tokens.scss`](src/assets/styles/_tokens.scss), único lugar com
valores literais de estilo, no padrão visual da Bem na Web: coral como cor principal, teal como
secundária, neutros e tons semânticos (pares fundo/texto com contraste AA). O Bootstrap é compilado
com esses tokens ([`_theme.scss`](src/assets/styles/_theme.scss)), e os componentes leem os mesmos
valores via `@use '@/assets/styles/tokens'`.

Estados nunca dependem só da cor: badges e etapas têm rótulo em texto, e "desconhecido" usa
marcador vazado ou tracejado.

## Licença

[MIT](LICENSE)
