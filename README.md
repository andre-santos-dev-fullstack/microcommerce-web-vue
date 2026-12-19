# MicroCommerce Web (Vue 3)

Painel administrativo para testar e demonstrar o
[MicroCommerce Lite](https://github.com/andre-santos-dev-fullstack/microcommerce-observability),
backend de microserviços em .NET: catálogo, pedidos, notificações e saúde dos serviços.

> Em construção. Concluídas: Etapa 0 (backend analisado em
> [docs/analise-backend.md](docs/analise-backend.md)), Etapa 1 (layout e design system) e Etapa 2
> (catálogo). Em desenvolvimento, a vitrine dos componentes fica em http://localhost:5173/dev/ui.

## Telas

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
