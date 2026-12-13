import type { Metadata } from "next";
import WeekScreen from "@/components/WeekScreen";

export const metadata: Metadata = { title: "Semana · Loop" };

export default function Page() {
  return <WeekScreen />;
}
