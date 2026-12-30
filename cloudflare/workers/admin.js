import resolveMapsLink from "../../apps/admin/api/resolve-maps-link.js";
import { withHeaders } from "./responses.js";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/api/resolve-maps-link") {
      return withHeaders(await resolveMapsLink(request));
    }
    return env.ASSETS.fetch(request);
  },
};
