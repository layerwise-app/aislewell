import { createCsrfMiddleware, createStart } from '@tanstack/react-start';

// The session cookie is sent from other sites too, because the Layerwise
// preview shows the app in a frame. Server functions therefore only answer
// requests that come from this site's own pages.
export const startInstance = createStart(() => ({
  requestMiddleware: [createCsrfMiddleware({ filter: ({ handlerType }) => handlerType === 'serverFn' })]
}));
