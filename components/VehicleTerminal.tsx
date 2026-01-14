'use client';

import { useMemo, useState } from "react";
import {
  calculateLoan,
  buildSmartContract,
  buildExportPayload,
  generateTransactionId,
  vehicleSchema,
  CURRENCY_FORMATTER,
  type VehicleFormData,
  type LoanBreakdown
} from "../utils/vehicle";

type ResultPayload = {
  transactionId: string;
  timestamp: string;
  breakdown: LoanBreakdown;
  contract: string;
  exportData: ReturnType<typeof buildExportPayload>;
};

type FormErrors = Partial<Record<keyof VehicleFormData, string>>;

const formatter = new Intl.DateTimeFormat("en-KE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
});

export default function VehicleTerminal() {
  const [formData, setFormData] = useState<VehicleFormData>(() => ({
    model: "",
    year: new Date().getFullYear(),
    cc: 2000,
    color: "",
    price: 15000000,
    termMonths: 60,
    apr: 0.14
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<ResultPayload | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const aprDisplay = useMemo(
    () => `${(formData.apr * 100).toFixed(2)}%`,
    [formData.apr]
  );

  function updateField<Key extends keyof VehicleFormData>(
    key: Key,
    value: VehicleFormData[Key]
  ) {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCopyFeedback(null);

    const parsed = vehicleSchema.safeParse(formData);
    if (!parsed.success) {
      const fieldErrors: FormErrors = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof VehicleFormData;
        fieldErrors[key] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    const safeData = parsed.data;
    const breakdown = calculateLoan(safeData);
    const transactionId = generateTransactionId();
    const timestamp = formatter
      .format(new Date())
      .replace(",", "")
      .replace(/\//g, "-");
    const contract = buildSmartContract(
      safeData,
      breakdown,
      transactionId,
      timestamp
    );
    const exportData = buildExportPayload(
      safeData,
      transactionId,
      breakdown,
      timestamp
    );

    setResult({
      transactionId,
      timestamp,
      breakdown,
      contract,
      exportData
    });
  }

  async function copyToClipboard(payload: string) {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setCopyFeedback("Clipboard unavailable in this environment");
      setTimeout(() => setCopyFeedback(null), 2400);
      return;
    }

    await navigator.clipboard.writeText(payload);
    setCopyFeedback("Copied to clipboard");
    setTimeout(() => setCopyFeedback(null), 2400);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:py-16">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          SYLIVIA KIMANI EXCLUSIVE MOTORS
        </h1>
        <p className="text-sm text-slate-400 sm:text-base">
          Luxury Vehicle Sales Terminal with instant financing and export-ready
          payloads.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form
          className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl shadow-slate-950/50 backdrop-blur"
          onSubmit={handleSubmit}
        >
          <div className="space-y-4">
            <FormField
              label="Model"
              input={
                <input
                  type="text"
                  value={formData.model}
                  onChange={(event) =>
                    updateField("model", event.target.value.toUpperCase())
                  }
                  placeholder="Maybach S680"
                  className="field-input"
                />
              }
              error={errors.model}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Edition Year"
                input={
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(event) =>
                      updateField("year", Number(event.target.value))
                    }
                    min="1990"
                    max={new Date().getFullYear() + 1}
                    className="field-input"
                  />
                }
                error={errors.year}
              />
              <FormField
                label="Engine (cc)"
                input={
                  <input
                    type="number"
                    value={formData.cc}
                    onChange={(event) =>
                      updateField("cc", Number(event.target.value))
                    }
                    min="600"
                    max="8000"
                    step="100"
                    className="field-input"
                  />
                }
                error={errors.cc}
              />
              <FormField
                label="Exterior Finish"
                input={
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(event) =>
                      updateField("color", event.target.value)
                    }
                    placeholder="Obsidian Black"
                    className="field-input"
                  />
                }
                error={errors.color}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Cash Price (KES)"
                hint="Inclusive of duties & levies"
                input={
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(event) =>
                      updateField("price", Number(event.target.value))
                    }
                    min="500000"
                    step="50000"
                    className="field-input"
                  />
                }
                error={errors.price}
              />
              <FormField
                label="Financing Term (months)"
                input={
                  <input
                    type="number"
                    value={formData.termMonths}
                    onChange={(event) =>
                      updateField("termMonths", Number(event.target.value))
                    }
                    min="12"
                    max="120"
                    className="field-input"
                  />
                }
                error={errors.termMonths}
              />
              <FormField
                label="Annual Percentage Rate"
                hint={aprDisplay}
                input={
                  <input
                    type="range"
                    min="0.05"
                    max="0.3"
                    step="0.005"
                    value={formData.apr}
                    onChange={(event) =>
                      updateField("apr", Number(event.target.value))
                    }
                    className="field-range"
                  />
                }
                error={errors.apr}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-base font-semibold text-emerald-950 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            Deploy Smart Contract
          </button>
          {copyFeedback ? (
            <p className="text-xs font-medium text-emerald-400">
              {copyFeedback}
            </p>
          ) : null}

          {result ? (
            <FinancingSnapshot
              breakdown={result.breakdown}
              price={formData.price}
            />
          ) : (
            <PlaceholderSnapshot />
          )}
        </form>

        <aside className="flex flex-col gap-4">
          <ResultPanel result={result} copyToClipboard={copyToClipboard} />
        </aside>
      </section>
    </div>
  );
}

type FormFieldProps = {
  label: string;
  input: React.ReactNode;
  hint?: string;
  error?: string;
};

function FormField({ label, input, hint, error }: FormFieldProps) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="flex items-center justify-between gap-2 text-slate-300">
        <span className="font-semibold uppercase tracking-wide">{label}</span>
        {hint ? (
          <span className="text-xs font-normal text-slate-500">{hint}</span>
        ) : null}
      </span>
      {input}
      {error ? (
        <span className="text-xs font-medium text-rose-400">{error}</span>
      ) : null}
    </label>
  );
}

function FinancingSnapshot({
  breakdown,
  price
}: {
  breakdown: LoanBreakdown;
  price: number;
}) {
  const rows = [
    { label: "Cash Price", value: CURRENCY_FORMATTER.format(price) },
    {
      label: "Monthly",
      value: CURRENCY_FORMATTER.format(breakdown.monthlyPayment)
    },
    {
      label: "Total Paid",
      value: CURRENCY_FORMATTER.format(breakdown.totalPaid)
    },
    {
      label: "Interest",
      value: CURRENCY_FORMATTER.format(breakdown.totalInterest)
    }
  ];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-200">
      <h2 className="mb-3 text-base font-semibold text-emerald-400">
        Live Financing Snapshot
      </h2>
      <dl className="grid gap-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between">
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              {row.label}
            </dt>
            <dd className="font-medium text-slate-100">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PlaceholderSnapshot() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-4 text-sm text-slate-500">
      <h2 className="mb-3 text-base font-semibold text-slate-400">
        Financing snapshot pending
      </h2>
      <p>
        Complete the form and deploy the smart contract to preview the loan
        schedule and export data.
      </p>
    </div>
  );
}

function ResultPanel({
  result,
  copyToClipboard
}: {
  result: ResultPayload | null;
  copyToClipboard: (payload: string) => Promise<void>;
}) {
  if (!result) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 text-center text-sm text-slate-500">
        <p>Awaiting vehicle specifications...</p>
        <p className="mt-2">
          Your completed smart contract will render here for instant copy and
          export operations.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-emerald-900 bg-slate-900/60 p-5 font-mono text-xs text-emerald-200 shadow-xl shadow-emerald-900/20">
        <div className="mb-3 flex items-center justify-between gap-2 font-sans text-[11px] uppercase tracking-wide text-emerald-400">
          <span>ASCII Smart Contract</span>
          <button
            type="button"
            className="rounded-lg border border-emerald-500 px-2 py-1 text-[10px] font-semibold uppercase text-emerald-300 transition hover:bg-emerald-400/10"
            onClick={() => copyToClipboard(result.contract)}
          >
            Copy Block
          </button>
        </div>
        <pre className="whitespace-pre overflow-auto">{result.contract}</pre>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-sm text-slate-100">
        <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-wide text-slate-500">
          <span>API Export Payload</span>
          <button
            type="button"
            className="rounded-lg border border-slate-700 px-2 py-1 text-[10px] font-semibold uppercase text-slate-300 transition hover:bg-slate-700/40"
            onClick={() =>
              copyToClipboard(
                JSON.stringify(result.exportData, null, 2)
              )
            }
          >
            Copy JSON
          </button>
        </div>
        <pre className="whitespace-pre-wrap break-words text-xs text-slate-300">
          {JSON.stringify(result.exportData, null, 2)}
        </pre>
      </section>
    </div>
  );
}
