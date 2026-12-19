# MicroCommerce Web (Vue 3)

Painel administrativo para testar e demonstrar o
[MicroCommerce Lite](https://github.com/andre-santos-dev-fullstack/microcommerce-observability),
backend de microserviços em .NET: catálogo, pedidos, notificações e saúde dos serviços.

> Em construção. Etapa 0 concluída: projeto configurado e backend analisado em
> [docs/analise-backend.md](docs/analise-backend.md).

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

## Licença

[MIT](LICENSE)
