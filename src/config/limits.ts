/**
 * Limites de validação do backend, espelhados para validar antes de enviar. Fonte:
 * Catalog `Product` e `ProductDtos`, Order `Order` e `OrderDtos`, `MaxPageSize` dos serviços.
 */
export const limits = {
  product: {
    nameMax: 200,
    descriptionMax: 1000,
    priceMin: 0.01,
    priceMax: 1_000_000_000,
    stockMax: 2_147_483_647, // int.MaxValue
  },
  order: {
    customerEmailMax: 254,
    quantityMin: 1,
    quantityMax: 1000,
  },
  pageSizeMax: 100,
} as const
