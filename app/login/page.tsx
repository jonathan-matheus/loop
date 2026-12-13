import type { Metadata } from "next";
import LoginScreen from "@/components/LoginScreen";

export const metadata: Metadata = { title: "Entrar · Loop" };

export default function Page() {
  return <LoginScreen />;
}
