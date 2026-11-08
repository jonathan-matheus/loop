import type { Metadata } from "next";
import MonthScreen from "@/components/MonthScreen";

export const metadata: Metadata = { title: "Mês · Loop" };

export default function Page() {
  return <MonthScreen />;
}
