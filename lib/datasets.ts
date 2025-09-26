// lib/datasets.ts
export type Sale = {
  id: string;
  region: "APAC" | "EMEA" | "AMER";
  amount: number;
  product: string;
  date: string; // ISO string
};

export const SALES: Sale[] = [
  { id: "S-1001", region: "APAC", amount: 1200, product: "Pro Plus", date: "2025-08-02" },
  { id: "S-1002", region: "EMEA", amount: 900, product: "Starter", date: "2025-08-05" },
  { id: "S-1003", region: "AMER", amount: 2100, product: "Enterprise", date: "2025-08-09" },
  { id: "S-1004", region: "APAC", amount: 650, product: "Starter", date: "2025-08-12" }
];

export function querySalesByRegion(region: Sale["region"]) {
  return SALES.filter(s => s.region === region);
}

export function totalSales(region?: Sale["region"]) {
  const rows = region ? SALES.filter(s => s.region === region) : SALES;
  return rows.reduce((acc, r) => acc + r.amount, 0);
}
