import { configureStoreSearch, defineMiddlewares } from '@medusajs/framework/http'

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
// Categories have no channel, so only active, public ones are searchable.
export default defineMiddlewares({
  routes: [
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
            product_category: {
              filters: () => ({ is_active: true, is_internal: false }),
            },
          },
        }),
      ],
    },
  ],
})
