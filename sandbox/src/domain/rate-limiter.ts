export type RateLimiter = {
	take(key: string): boolean;
	/** Oublie les clés revenues à pleine capacité ; renvoie leur nombre. */
	prune(): number;
	size(): number;
};

export type RateLimiterOptions = {
	capacity: number;
	refillPerSecond: number;
	now: () => number;
};

type Bucket = { tokens: number; updatedAt: number };

/** Seau à jetons par clé (l'adresse IP du visiteur) : une rafale autorisée, puis un débit régulier. */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
	const buckets = new Map<string, Bucket>();

	const refill = (bucket: Bucket) => {
		const now = options.now();
		const elapsedSeconds = (now - bucket.updatedAt) / 1000;
		bucket.tokens = Math.min(options.capacity, bucket.tokens + elapsedSeconds * options.refillPerSecond);
		bucket.updatedAt = now;
	};

	return {
		take(key) {
			const bucket = buckets.get(key) ?? { tokens: options.capacity, updatedAt: options.now() };
			buckets.set(key, bucket);
			refill(bucket);
			if (bucket.tokens < 1) return false;
			bucket.tokens -= 1;
			return true;
		},
		prune() {
			let removed = 0;
			for (const [key, bucket] of buckets) {
				refill(bucket);
				if (bucket.tokens >= options.capacity) {
					buckets.delete(key);
					removed += 1;
				}
			}
			return removed;
		},
		size() {
			return buckets.size;
		},
	};
}
