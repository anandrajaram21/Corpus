"use client";

import { useRef, useState } from "react";
import { DownloadSimpleIcon, UploadSimpleIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export function DataBackupActions() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<"export" | "import" | null>(null);

  async function exportData() {
    setBusy("export");
    setStatus(null);

    try {
      const response = await fetch("/api/data");
      if (!response.ok) throw new Error("Export failed.");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = getBackupFilename(response);
      link.click();
      URL.revokeObjectURL(url);
      setStatus("Backup downloaded.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setBusy(null);
    }
  }

  async function importData(file: File | undefined) {
    if (!file) return;

    const confirmed = window.confirm(
      "Importing this backup replaces all of your current goals, investments, transactions and allocations. Continue?",
    );
    if (!confirmed) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setBusy("import");
    setStatus(null);

    try {
      const payload: unknown = JSON.parse(await file.text());
      const response = await fetch("/api/data", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Import failed.");

      setStatus("Backup imported.");
      window.location.reload();
    } catch (error) {
      setStatus(
        error instanceof SyntaxError
          ? "That file is not valid JSON."
          : error instanceof Error
            ? error.message
            : "Import failed.",
      );
    } finally {
      setBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button
          disabled={busy !== null}
          onClick={exportData}
          size="sm"
          type="button"
          variant="outline"
        >
          <DownloadSimpleIcon />
          {busy === "export" ? "Exporting" : "Export"}
        </Button>
        <Button
          disabled={busy !== null}
          onClick={() => fileInputRef.current?.click()}
          size="sm"
          type="button"
          variant="outline"
        >
          <UploadSimpleIcon />
          {busy === "import" ? "Importing" : "Import"}
        </Button>
      </div>
      <input
        accept="application/json,.json"
        aria-label="Import backup file"
        className="hidden"
        onChange={(event) => void importData(event.target.files?.[0])}
        ref={fileInputRef}
        type="file"
      />
      {status ? (
        <p aria-live="polite" className="text-muted-foreground px-1 text-xs">
          {status}
        </p>
      ) : null}
    </div>
  );
}

function getBackupFilename(response: Response) {
  const contentDisposition = response.headers.get("content-disposition");
  const filename = contentDisposition?.match(/filename="(?<filename>[^"]+)"/)
    ?.groups?.filename;

  return filename ?? "corpus-backup.json";
}
