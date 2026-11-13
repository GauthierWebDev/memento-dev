import type { Server } from "vike/types";
import { createApp } from "./src/server/app";
import { responseHeaders } from "./src/server/response-headers";

const DEFAULT_PORT = 3000;
const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : DEFAULT_PORT;

// https://vike.dev/server
export default {
  fetch: createApp().fetch,
  // Runs around the static files (pre-rendered pages, assets) and the application.
  middleware: [responseHeaders],
  prod: {
    port,
  },
} satisfies Server & { middleware: unknown[] };
