import { createCsrfMiddleware, createStart } from '@tanstack/react-start'
import { softrAuthMiddleware } from '@softr/sdk'

export const startInstance = createStart(() => ({
  requestMiddleware: [
    createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === 'serverFn' }),
    softrAuthMiddleware(),
  ],
}))
