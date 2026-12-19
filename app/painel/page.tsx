import type { Metadata } from "next";
import Painel from "./Painel";
import "./painel.css";
export const metadata: Metadata = {
  title: "Painel privado | Jack Designer",
  robots: { index: false, follow: false, nocache: true },
};
export default function Page() {
  return <Painel />;
}
