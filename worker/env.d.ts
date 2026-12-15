// Tipos mínimos del entorno de Cloudflare que usa este Worker.
declare module "cloudflare:workers" {
  export class DurableObject<E = unknown> {
    constructor(ctx: DurableObjectState, env: E);
    protected ctx: DurableObjectState;
    protected env: E;
  }
}

interface DurableObjectState {
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put<T>(key: string, value: T): Promise<void>;
  };
}
