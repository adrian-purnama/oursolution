function numbersOf(version: string): number[] {
  return version.split(/[-+]/)[0].split(".").map(Number);
}

/** Whether `version` comes before `other`, by its three numbers. */
export function isOlder(version: string, other: string): boolean {
  const [left, right] = [numbersOf(version), numbersOf(other)];
  const at = left.findIndex((part, index) => part !== right[index]);
  return at !== -1 && left[at] < right[at];
}
