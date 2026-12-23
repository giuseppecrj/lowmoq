import handler from "vinext/server/fetch-handler";
import { apexRedirectFromRequest } from "./lib/host-redirect";

type WorkerHandler = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Response | Promise<Response>;
};

const vinext = handler as WorkerHandler;

const worker = {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const apex = apexRedirectFromRequest(request);
    if (apex) return Response.redirect(apex, 301);
    return vinext.fetch(request, env, ctx);
  },
};

export default worker;
