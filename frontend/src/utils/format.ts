// Display helpers only. All calculations happen in the engine.

export const fmtKB = (kb: number) =>
  kb >= 1024 && kb % 1024 === 0 ? `${kb / 1024} MB` : kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`;

export const fmtPct = (n: number) => `${n.toFixed(1)}%`;

export const fmtTime = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Trigger a browser download of text content. */
export function downloadText(filename: string, text: string, mime = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
