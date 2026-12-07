declare module 'ecommerce-saas-backend' {
  import type { IncomingMessage, ServerResponse } from 'http';
  export const app: (req: IncomingMessage, res: ServerResponse) => void;
}
