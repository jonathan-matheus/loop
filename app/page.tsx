import type { Metadata } from "next";
import TodayScreen from "@/components/TodayScreen";

export const metadata: Metadata = { title: "Hoje · Loop" };

export default function Page() {
  return <TodayScreen />;
}
