# Análise do backend (Etapa 0)

Levantamento feito no repositório `MicroCommerceLite` (.NET 10, commit `e332c25`) antes de escrever
qualquer tela. Tudo aqui foi conferido no código-fonte e nos testes de integração; nada foi
deduzido só pelo nome.

## Serviços e portas

| Serviço              | `dotnet run` | Docker (host) | Exposto ao navegador?                         |
| -------------------- | ------------ | ------------- | --------------------------------------------- |
| API Gateway (YARP)   | 5000         | 5000          | Sim, com CORS para `localhost:5173` e `:3000` |
| Catalog Service      | 5001         | 5001          | Não (sem CORS)                                |
| Order Service        | 5002         | 5002          | Não (sem CORS)                                |
| Notification Service | 5003         | 5003          | Não (sem CORS)                                |
| RabbitMQ             | —            | 5672 / 15672  | Não (management exige usuário e senha)        |
| PostgreSQL           | —            | 5433          | Não                                           |

O Gateway só roteia `/api/products/**` → Catalog e `/api/orders/**` → Order, e expõe o próprio
`/health`. Ele repassa e devolve o header `X-Correlation-Id` (exposto via CORS, junto com
`Location`).

## Endpoints

### Catalog (`/api/products`, via Gateway)

| Método | Rota                                          | Sucesso | Erros    |
| ------ | --------------------------------------------- | ------- | -------- |
| GET    | `/api/products?page=1&pageSize=20`            | 200     | —        |
| GET    | `/api/products/{id}`                          | 200     | 404      |
| POST   | `/api/products`                               | 201     | 400      |
| PUT    | `/api/products/{id}` (nome, descrição, preço) | 200     | 400, 404 |
| DELETE | `/api/products/{id}`                          | 204     | 404      |
| GET    | `/api/products/{id}/availability?quantity=N`  | 200     | 400, 404 |
| PUT    | `/api/products/{id}/stock` (`{ quantity }`)   | 200     | 400, 404 |

### Order (`/api/orders`, via Gateway)

| Método | Rota                             | Sucesso | Erros                   |
| ------ | -------------------------------- | ------- | ----------------------- |
| GET    | `/api/orders?page=1&pageSize=20` | 200     | —                       |
| GET    | `/api/orders/{id}`               | 200     | 404                     |
| POST   | `/api/orders`                    | 201     | 400, 422, 503           |
| POST   | `/api/orders/{id}/cancel`        | 200     | 400 (já cancelado), 404 |

### Notification (fora do Gateway)

| Método | Rota                                  | Sucesso |
| ------ | ------------------------------------- | ------- |
| GET    | `/api/notifications?count=20` (1–100) | 200     |

### Health checks (todos os serviços e o Gateway)

| Rota            | Significado                                                  | Resposta                          |
| --------------- | ------------------------------------------------------------ | --------------------------------- |
| `/health/live`  | O processo responde; nenhuma dependência consultada          | 200 `Healthy`                     |
| `/health/ready` | Dependências essenciais OK; `Degraded` conta como não pronto | 200 ou 503                        |
| `/health`       | Todos os checks                                              | 200 (`Healthy`/`Degraded`) ou 503 |

O corpo é **texto puro** (`Healthy`, `Degraded`, `Unhealthy`), sem detalhe por check.

| Serviço      | Checks registrados                                                                                                            |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Gateway      | Nenhum: só diz que o processo do Gateway responde, nada sobre os serviços atrás                                               |
| Catalog      | `catalog-db` (ready)                                                                                                          |
| Order        | `order-db` (ready); `order-outbox` (só em `/health`, Degraded se houver evento represado > 30 s); MassTransit (sem tag ready) |
| Notification | MassTransit/RabbitMQ (ready): sem broker, o serviço não está pronto                                                           |

## Contratos

Espelhados em [`src/types/api.ts`](../src/types/api.ts). Pontos que afetam as telas:

- **Status do pedido:** só `Created` e `Cancelled`. Não há "pendente", "concluído", "pago" nem
  "estoque reservado".
- **Estoque não é reservado nem baixado.** O Order consulta disponibilidade no Catalog na criação
  e só. O pedido não altera `stockQuantity`.
- **Paginação sem total.** Listagens devolvem só o array (`pageSize` máx. 100), sem contagem.
- **Sem busca nem filtro** no backend. Produtos vêm ordenados por nome; pedidos, do mais recente.
- **Erros em ProblemDetails.** 400 de modelo traz `errors` como objeto com chaves em PascalCase
  (`Name`, `Price`, `CustomerEmail`...); 400 de regra traz `detail` em português; 422 do Order traz
  `errors` como lista de motivos; 503 do Order = Catalog indisponível.
- **Notificações em memória**, por instância: somem quando o Notification Service reinicia.

## Consequências para o frontend

1. **Chamadas de negócio** vão direto ao Gateway (`VITE_API_BASE_URL=http://localhost:5000`).
   Precisa rodar em `localhost:5173`, origem liberada no CORS.
2. **Health checks dos serviços e notificações** não passam pelo Gateway e os serviços não têm
   CORS. Sem alterar o backend, o Vite faz proxy de `/_services/{catalog,order,notification}` para
   as portas 5001–5003 (dev e preview). Fora do Vite, quem publicar o frontend precisa fazer o
   mesmo repasse.
3. **RabbitMQ** não tem endpoint acessível ao navegador. O sinal real disponível é a readiness do
   Notification Service, cujo único check essencial é a conexão do MassTransit com o broker. O
   painel deve mostrar isso como sinal indireto, e "desconhecido" quando o Notification não
   responde — nunca deduzir pelo Gateway.
4. **Dashboard:** "pendentes" e "concluídos" não existem no domínio. Os indicadores reais são
   pedidos `Created` e `Cancelled`. Sem total no backend, a contagem exige ler as listagens
   inteiras (o painel lê até 1.000 registros de cada e marca o total como mínimo acima disso).
   "Baixo estoque" é calculável a partir de `stockQuantity`, com limite definido no frontend.
5. **Acompanhamento do pedido:** o backend não persiste histórico de eventos nem expõe o outbox.
   - _Pedido criado_: confirmado pela existência do pedido.
   - _Estoque validado_: confirmado implicitamente (o pedido só é gravado se passou na validação).
     _Reservado_ não acontece.
   - _Evento publicado_: não há confirmação por pedido. O máximo é o `/health` do Order
     (outbox em dia ou com eventos represados), que é global.
   - _Notificação processada_: confirmável cruzando `orderId` em `/api/notifications`, enquanto a
     instância do Notification não reiniciar.
6. **Busca de produtos** só pode ser local, sobre a página carregada.

## Evoluções sugeridas no backend (não feitas)

- Rota `/api/notifications` e health checks dos serviços no Gateway.
- Health check com resposta JSON por check (ex.: `UIResponseWriter`), para mostrar o motivo.
- Total de registros nas listagens e filtro por nome/status.
- Histórico de eventos do pedido (ou status de entrega do outbox por pedido).
- Persistência das notificações.
