import type { Server } from "vike/types";
import { createApp } from "./src/server/app";

const DEFAULT_PORT = 3000;
const port = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : DEFAULT_PORT;

// https://vike.dev/server
export default {
  fetch: createApp().fetch,
  prod: {
    port,
  },
} satisfies Server;
