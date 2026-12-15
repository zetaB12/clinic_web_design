// Punto de entrada: /api/* lo atiende el Worker; el resto son los archivos de la web.
import { handleApi, type Env, type LimiterStub } from "./api.ts";
export { Limiter } from "./limiter.ts";

type Bindings = Env & {
  ASSETS: { fetch(request: Request): Promise<Response> };
  LIMITER: { idFromName(name: string): unknown; get(id: unknown): LimiterStub };
};

export default {
  fetch(request: Request, env: Bindings) {
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    return handleApi(request, env, () => env.LIMITER.get(env.LIMITER.idFromName("global")));
  },
};
