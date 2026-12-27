"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { productsApi, type ApiCategory } from "@/lib/api";
import { triggerFileDownload } from "@/lib/export-download";

interface ProductCsvImportDialogProps {
  open: boolean;
  categories: ApiCategory[];
  onClose: () => void;
  onImported: (createdCount: number) => void;
}

interface ImportResult {
  dry_run: boolean;
  total_rows: number;
  valid_count: number;
  error_count: number;
  created_count: number;
  preview: {
    row: number;
    name: string;
    category: string;
    price: string;
    discount_price: string | null;
    stock: number;
    is_active: boolean;
  }[];
  errors: { row: number; message: string }[];
}

export default function ProductCsvImportDialog({
  open,
  categories,
  onClose,
  onImported,
}: ProductCsvImportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      setError(null);
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;

    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);

    if ("closedBy" in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener("close", handleClose);
    }

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [open, onClose]);

  const handleDownloadTemplate = () => {
    const sampleCategory = categories[0]?.name || "Electronics";
    const template = [
      "name,category,price,discount_price,stock,is_active,description",
      `USB-C 100W GaN Charger,${sampleCategory},59.99,49.99,35,true,Compact 3-port fast charger`,
      `Aluminum Laptop Stand,${sampleCategory},39.00,,20,true,Ergonomic foldable aluminum desk stand`,
    ].join("\n");
    triggerFileDownload({
      content: template,
      filename: "products-import-template.csv",
      contentType: "text/csv; charset=utf-8",
    });
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) {
      setError("CSV file exceeds 500 KB limit.");
      return;
    }
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setResult(null);
    setError(null);
  };

  const runImport = async (dryRun: boolean) => {
    if (!csvText.trim()) {
      setError("Select a CSV file or paste CSV rows first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await productsApi.importCsv({
        csv_content: csvText,
        dry_run: dryRun,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || "CSV import failed.");
      }
      setResult(res.data);
      if (!dryRun && res.data.created_count > 0) {
        onImported(res.data.created_count);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="csv-import-dialog-title"
      className="m-auto w-[min(760px,calc(100vw-2rem))] max-h-[88vh] rounded-2xl border border-[#E6E8EF] bg-white p-0 shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#ECEDF2]">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#F1F0FF] text-[#5B4FE9] flex items-center justify-center">
            <FileSpreadsheet size={20} aria-hidden="true" />
          </span>
          <div>
            <h1 id="csv-import-dialog-title" className="text-lg font-bold text-[#14171F]">
              Import Products from CSV
            </h1>
            <p className="text-xs text-[#6B7280]">
              Validate rows with a dry run before creating products in the catalog (max 250 rows).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close CSV import dialog"
          className="p-2 rounded-xl text-[#6B7280] hover:bg-[#F6F7FA] hover:text-[#14171F] cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 space-y-5 overflow-y-auto max-h-[calc(88vh-136px)] zentra-scroll">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#F8F9FB] border border-[#ECEDF2]">
          <div className="text-xs text-[#525866]">
            <p className="font-semibold text-[#14171F]">
              Required columns: <code>name</code>, <code>price</code>, and <code>category</code> (or <code>category_id</code>)
            </p>
            <p className="mt-0.5">
              Optional: <code>discount_price</code>, <code>stock</code>, <code>is_active</code>, <code>description</code>, <code>image_url</code>
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex min-h-9 items-center gap-1.5 px-3 rounded-lg bg-white border border-[#E2E5EE] text-xs font-semibold text-[#374151] hover:border-[#5B4FE9] hover:text-[#5B4FE9] cursor-pointer"
          >
            <Download size={14} aria-hidden="true" />
            Download Template
          </button>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-10 items-center gap-2 px-4 rounded-xl bg-white border border-[#E2E5EE] text-xs font-semibold text-[#374151] hover:bg-[#F6F7FA] cursor-pointer">
              <Upload size={14} aria-hidden="true" />
              <span>{fileName ? `Loaded: ${fileName}` : "Choose .csv file"}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => void handleFileSelect(e)}
                className="sr-only"
              />
            </label>
            {csvText && (
              <button
                type="button"
                onClick={() => {
                  setCsvText("");
                  setFileName(null);
                  setResult(null);
                  setError(null);
                }}
                className="text-xs font-semibold text-[#6B7280] hover:text-rose-600 cursor-pointer"
              >
                Clear input
              </button>
            )}
          </div>

          <label htmlFor="csv-paste-input" className="sr-only">
            Paste CSV rows
          </label>
          <textarea
            id="csv-paste-input"
            rows={5}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setResult(null);
            }}
            placeholder="name,category,price,discount_price,stock,is_active,description&#10;Wireless Mouse,Electronics,39.99,29.99,50,true,Ergonomic optical mouse"
            className="w-full rounded-xl border border-[#E6E8EF] bg-[#F6F7FA] focus:bg-white p-3 font-mono text-xs text-[#14171F] focus:outline-none focus:ring-2 focus:ring-[#635BFF]/25 focus:border-[#5B4FE9]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2"
          >
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] text-slate-500">Total Rows</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums">{result.total_rows}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-[11px] text-emerald-700">
                  {result.dry_run ? "Valid Rows" : "Imported"}
                </p>
                <p className="text-lg font-bold text-emerald-700 tabular-nums">
                  {result.dry_run ? result.valid_count : result.created_count}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <p className="text-[11px] text-rose-700">Errors</p>
                <p className="text-lg font-bold text-rose-700 tabular-nums">{result.error_count}</p>
              </div>
            </div>

            {!result.dry_run && result.created_count > 0 && (
              <div
                role="status"
                className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"
              >
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" aria-hidden="true" />
                <span>
                  Successfully imported {result.created_count} product
                  {result.created_count === 1 ? "" : "s"} into the catalog.
                </span>
              </div>
            )}

            {result.errors.length > 0 && (
              <div className="rounded-xl border border-rose-200 overflow-hidden">
                <div className="px-3.5 py-2 bg-rose-50 text-xs font-bold text-rose-800">
                  Validation Errors ({result.errors.length})
                </div>
                <ul className="divide-y divide-rose-100 max-h-36 overflow-y-auto text-xs">
                  {result.errors.map((err, idx) => (
                    <li key={`${err.row}-${idx}`} className="px-3.5 py-2 text-rose-700">
                      <span className="font-mono font-bold mr-2">Row {err.row}:</span>
                      {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.preview.length > 0 && (
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 text-xs font-bold text-slate-700">
                  Preview ({result.preview.length} valid row{result.preview.length === 1 ? "" : "s"})
                </div>
                <div className="overflow-x-auto max-h-44">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Product</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2 text-right">Price</th>
                        <th className="px-3 py-2 text-right">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.preview.map((row) => (
                        <tr key={row.row}>
                          <td className="px-3 py-2 font-mono text-slate-500">{row.row}</td>
                          <td className="px-3 py-2 font-medium text-slate-900">{row.name}</td>
                          <td className="px-3 py-2 text-slate-600">{row.category}</td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums">
                            ${row.price}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{row.stock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4 bg-[#F8F9FB] border-t border-[#ECEDF2]">
        <button
          type="button"
          onClick={onClose}
          className="min-h-10 px-4 rounded-xl border border-[#E2E5EE] bg-white text-xs font-semibold text-[#525866] hover:bg-slate-50 cursor-pointer"
        >
          Close
        </button>
        <button
          type="button"
          disabled={busy || !csvText.trim()}
          onClick={() => void runImport(true)}
          className="min-h-10 px-4 rounded-xl border border-[#5B4FE9] bg-white text-xs font-semibold text-[#5B4FE9] hover:bg-[#F1F0FF] disabled:opacity-50 cursor-pointer"
        >
          {busy ? "Validating..." : "Validate (Dry Run)"}
        </button>
        <button
          type="button"
          disabled={busy || !csvText.trim() || (result !== null && result.valid_count === 0)}
          onClick={() => void runImport(false)}
          className="min-h-10 px-4 rounded-xl bg-[#5B4FE9] hover:bg-[#4E43DC] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
        >
          {busy ? "Importing..." : "Import Valid Products"}
        </button>
      </div>
    </dialog>
  );
}
