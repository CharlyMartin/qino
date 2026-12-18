import { type Assets, handleRequest } from "./handle-request";

type Env = { ASSETS: Assets };

// The Worker in front of the prerendered site (ADR 0003).
export default {
  fetch: (request: Request, env: Env) => handleRequest(request, env.ASSETS),
};
