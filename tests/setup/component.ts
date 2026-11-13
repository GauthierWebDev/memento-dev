import "@testing-library/jest-dom/vitest";
import { cleanup } from "@solidjs/testing-library";
import { afterEach } from "vitest";

// Vitest globals are disabled, so the automatic cleanup has to be registered here.
afterEach(cleanup);
