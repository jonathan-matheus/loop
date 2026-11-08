import type { Metadata } from "next";
import HistoryScreen from "@/components/HistoryScreen";

export const metadata: Metadata = { title: "Histórico · Loop" };

export default function Page() {
  return <HistoryScreen />;
}
