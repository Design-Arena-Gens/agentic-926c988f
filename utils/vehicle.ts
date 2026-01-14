import { z } from "zod";

export const vehicleSchema = z.object({
  model: z
    .string()
    .min(2, "Model name must contain at least 2 characters")
    .max(60, "Model name too long"),
  year: z
    .number({ invalid_type_error: "Year must be a number" })
    .int("Year must be a whole number")
    .gte(1990, "Vehicles older than 1990 are not eligible")
    .lte(new Date().getFullYear() + 1, "Year cannot be in the distant future"),
  cc: z
    .number({ invalid_type_error: "Engine displacement must be numeric" })
    .int("Engine displacement must be whole number")
    .gte(600, "Minimum displacement is 600cc")
    .lte(8000, "Maximum displacement is 8000cc"),
  color: z
    .string()
    .min(3, "Color must contain at least 3 characters")
    .max(30, "Color description too long"),
  price: z
    .number({ invalid_type_error: "Price must be numeric" })
    .gte(500000, "Minimum price is Ksh 500,000")
    .lte(200000000, "Maximum price is Ksh 200,000,000"),
  termMonths: z
    .number()
    .int()
    .gte(12, "Minimum term is 12 months")
    .lte(120, "Maximum term is 120 months"),
  apr: z.number().gte(0.01, "APR must be above 1%").lte(0.35, "APR is capped at 35%")
});

export type VehicleFormData = z.infer<typeof vehicleSchema>;

export type LoanBreakdown = {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
};

export const CURRENCY_FORMATTER = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 2
});

export function calculateLoan({
  price,
  termMonths,
  apr
}: Pick<VehicleFormData, "price" | "termMonths" | "apr">): LoanBreakdown {
  const monthlyRate = apr / 12;
  if (monthlyRate === 0) {
    const payment = price / termMonths;
    return {
      monthlyPayment: payment,
      totalPaid: price,
      totalInterest: 0
    };
  }

  const numerator = price * monthlyRate;
  const denominator = 1 - (1 + monthlyRate) ** -termMonths;
  const monthlyPayment = numerator / denominator;
  const totalPaid = monthlyPayment * termMonths;
  const totalInterest = totalPaid - price;

  return { monthlyPayment, totalPaid, totalInterest };
}

export function generateTransactionId(seed?: string): string {
  const source =
    seed ??
    crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase();
  return `SK${source}`;
}

export function buildSmartContract(
  data: VehicleFormData,
  breakdown: LoanBreakdown,
  transactionId: string,
  timestamp: string
): string {
  const asciiFrame = [
    "██████████████████████████████████████████████████",
    "█      SYLIVIA KIMANI EXCLUSIVE MOTORS (SKEM)    █",
    "██████████████████████████████████████████████████",
    `█ TRANSACTION ID : #${transactionId}`,
    `█ DATE ISSUED    : ${timestamp}`,
    "█ ",
    "█ VEHICLE DETAILS",
    `█ • Model        : ${data.model.toUpperCase()}`,
    `█ • Edition      : ${data.year}`,
    `█ • Power        : ${data.cc}cc V-Spec`,
    `█ • Finish       : ${data.color.toUpperCase()}`,
    "█",
    "█ FINANCIAL BREAKDOWN",
    `█ • Cash Price   : ${CURRENCY_FORMATTER.format(data.price)}`,
    `█ • Financing    : ${CURRENCY_FORMATTER.format(
      breakdown.monthlyPayment
    )} / month`,
    `█ • Term         : ${data.termMonths} Months (${(data.apr * 100).toFixed(
      2
    )}% APR)`,
    `█ • Total Cost   : ${CURRENCY_FORMATTER.format(breakdown.totalPaid)}`,
    `█ • Interest     : ${CURRENCY_FORMATTER.format(breakdown.totalInterest)}`,
    "██████████████████████████████████████████████████"
  ];

  return asciiFrame.join("\n");
}

export function buildExportPayload(
  data: VehicleFormData,
  transactionId: string,
  breakdown: LoanBreakdown,
  timestamp: string
) {
  return {
    id: transactionId,
    vehicle: data.model,
    edition: data.year,
    displacement_cc: data.cc,
    color: data.color,
    price: data.price,
    status: "SOLD",
    term_months: data.termMonths,
    apr: data.apr,
    monthly_payment: Number(breakdown.monthlyPayment.toFixed(2)),
    total_paid: Number(breakdown.totalPaid.toFixed(2)),
    total_interest: Number(breakdown.totalInterest.toFixed(2)),
    issued_at: timestamp
  };
}
