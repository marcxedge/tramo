interface DownloadsApi {
  save(req: { filename: string; data: Blob }): Promise<{ status: "saved" | "delivered" }>;
}
interface ClaudeHost {
  use(name: "downloads"): Promise<DownloadsApi | null>;
}

const host = (globalThis as { claude?: ClaudeHost }).claude;
// Inside a Claude artifact, files are offered through the host; elsewhere a plain link works.
const hosted: Promise<DownloadsApi | null> = host ? host.use("downloads").catch(() => null) : Promise.resolve(null);

export type SaveOutcome = "saved" | "declined" | "unavailable";

export async function saveFile(filename: string, bytes: ArrayBuffer, type: string): Promise<SaveOutcome> {
  const blob = new Blob([bytes], { type });
  if (host) {
    const api = await hosted;
    if (!api) return "unavailable";
    try {
      await api.save({ filename, data: blob });
      return "saved";
    } catch (e) {
      return (e as { code?: string }).code === "declined" ? "declined" : "unavailable";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "saved";
}
