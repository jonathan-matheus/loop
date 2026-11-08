import type { Metadata } from "next";
import SettingsScreen from "@/components/SettingsScreen";

export const metadata: Metadata = { title: "Ajustes · Loop" };

export default function Page() {
  return <SettingsScreen />;
}
