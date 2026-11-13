/** Keeps the first candidate of every width descriptor (an invalid srcset repeats them). */
export function withUniqueDescriptors(srcset: string): string {
  const seenDescriptors = new Set<string>();

  return srcset
    .split(",")
    .map((candidate) => candidate.trim().split(/\s+/))
    .filter(([url, descriptor = ""]) => {
      if (!url || seenDescriptors.has(descriptor)) return false;
      seenDescriptors.add(descriptor);
      return true;
    })
    .map((parts) => parts.join(" "))
    .join(", ");
}
