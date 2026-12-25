import { rename } from "node:fs/promises";

const TRANSIENT_RENAME_CODES = new Set(["EPERM", "EACCES"]);

export async function atomicRename(source: string, destination: string): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      await rename(source, destination);
      return;
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
      if (!TRANSIENT_RENAME_CODES.has(code) || attempt >= 6) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
    }
  }
}
