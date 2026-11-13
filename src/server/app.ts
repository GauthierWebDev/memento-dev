import vike from "@vikejs/hono";
import { Hono } from "hono";

export function createApp(): Hono {
  const app = new Hono();

  vike(app);

  return app;
}
