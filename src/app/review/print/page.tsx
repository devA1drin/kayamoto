import type { Metadata } from "next";
import MistakesSheet from "@/components/print/MistakesSheet";
export const metadata: Metadata = { title: "My mistakes sheet", robots: { index: false } };
export default function MistakesPrintPage() { return <MistakesSheet/>; }
