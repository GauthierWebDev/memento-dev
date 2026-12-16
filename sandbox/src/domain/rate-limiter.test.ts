import { beforeEach, describe, expect, it } from "vitest";
import { createRateLimiter, type RateLimiter } from "./rate-limiter.ts";

let clock = 0;
let limiter: RateLimiter;

beforeEach(() => {
	clock = 0;
	limiter = createRateLimiter({ capacity: 3, refillPerSecond: 1, now: () => clock });
});

describe("createRateLimiter", () => {
	it("laisse passer une rafale jusqu'à la capacité, puis refuse", () => {
		expect([limiter.take("1.1.1.1"), limiter.take("1.1.1.1"), limiter.take("1.1.1.1"), limiter.take("1.1.1.1")]).toEqual([true, true, true, false]);
	});

	it("compte chaque adresse séparément", () => {
		for (let attempt = 0; attempt < 3; attempt++) limiter.take("1.1.1.1");
		expect(limiter.take("2.2.2.2")).toBe(true);
	});

	it("rend un jeton par seconde écoulée, sans dépasser la capacité", () => {
		for (let attempt = 0; attempt < 3; attempt++) limiter.take("1.1.1.1");
		clock = 1000;
		expect(limiter.take("1.1.1.1")).toBe(true);
		expect(limiter.take("1.1.1.1")).toBe(false);
		clock = 60_000;
		expect([limiter.take("1.1.1.1"), limiter.take("1.1.1.1"), limiter.take("1.1.1.1"), limiter.take("1.1.1.1")]).toEqual([true, true, true, false]);
	});

	it("oublie les adresses revenues à pleine capacité, pour borner la mémoire", () => {
		limiter.take("1.1.1.1");
		limiter.take("2.2.2.2");
		clock = 500;
		expect(limiter.prune()).toBe(0);
		clock = 1000;
		expect(limiter.prune()).toBe(2);
		expect(limiter.size()).toBe(0);
	});
});
