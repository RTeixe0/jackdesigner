import type { Metadata } from "next";
import { connection } from "next/server";
import { emailReady, useEmail } from "@/lib/painel-auth";
import { oldReady } from "@/lib/painel";
import Painel from "./Painel";
import "./painel.css";
export const metadata: Metadata = {
  title: "Painel privado | Jack Designer",
  robots: { index: false, follow: false, nocache: true },
};
export default async function Page() {
  await connection();
  return (
    <Painel
      emailLogin={emailReady || (useEmail && !oldReady)}
      antigo={oldReady}
    />
  );
}
