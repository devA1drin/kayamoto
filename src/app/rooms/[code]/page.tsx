import type { Metadata } from "next";
import { Suspense } from "react";
import RoomView from "@/components/rooms/RoomView";
export const metadata: Metadata = { title: "Study room", robots: { index: false } };
async function FromParams({ params }: { params: PageProps<"/rooms/[code]">["params"] }) { const { code } = await params; return <RoomView code={code}/>; }
export default function RoomPage({ params }: PageProps<"/rooms/[code]">) { return <Suspense fallback={<div className="page" aria-busy="true"/>}><FromParams params={params}/></Suspense>; }
