export type ExportFormat = "csv" | "json";

export interface ExportFileResult {
  content: string;
  filename: string;
  contentType: string;
}

export function buildExportQuery(
  params: Record<string, string | number | boolean | null | undefined>
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const str = String(value).trim();
    if (!str || str.toLowerCase() === "all") continue;
    query.set(key, str);
  }
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export function extractDownloadFilename(
  contentDisposition: string | null | undefined,
  fallback: string
): string {
  if (!contentDisposition) return fallback;
  const match = /filename\*?=(?:UTF-8''|")?([^";\r\n]+)"?/i.exec(contentDisposition);
  if (!match || !match[1]) return fallback;
  const candidate = match[1].trim().replace(/[\\/]/g, "");
  return candidate || fallback;
}

export function triggerFileDownload(result: ExportFileResult): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const blob = new Blob([result.content], { type: result.contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
