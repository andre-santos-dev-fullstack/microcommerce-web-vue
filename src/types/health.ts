/**
 * Estado de um serviço como o painel o apresenta, derivado dos health checks do ASP.NET Core
 * (texto `Healthy`, `Degraded` ou `Unhealthy`, com HTTP 200 ou 503).
 *
 * `unknown` não é "fora do ar": é quando não há como saber — sem resposta interpretável, proxy não
 * configurado, ou um sinal indireto que depende de outro serviço que também não respondeu.
 */
export type HealthState = 'healthy' | 'degraded' | 'unhealthy' | 'unknown'
