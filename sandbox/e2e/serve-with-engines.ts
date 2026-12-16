import { spawn } from "node:child_process";
import { setup, teardown } from "../src/test/engines-setup.ts";

// Serveur des tests de bout en bout : Playwright lance le webServer avant tout globalSetup,
// c'est donc lui qui démarre les moteurs, puis l'API, et qui range tout à l'arrêt.
setup();
const api = spawn(process.execPath, ["src/main.ts"], { stdio: "inherit" });
const stop = () => api.kill("SIGTERM");
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
api.once("exit", (code) => {
	teardown();
	process.exit(code ?? 0);
});
