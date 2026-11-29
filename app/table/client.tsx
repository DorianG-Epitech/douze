"use client";

import { useSearchParams } from "next/navigation";
import { RoomApp } from "@/components/room/room-app";

export function TableClient() {
  const params = useSearchParams();
  const code = (params.get("code") ?? "").toUpperCase().replace(/[^A-Z]/g, "");
  if (code.length !== 4) {
    return (
      <main className="grid min-h-dvh place-items-center px-5 text-center">
        <p className="font-serif text-3xl">Il faut un code de quatre lettres.</p>
      </main>
    );
  }
  return <RoomApp code={code} />;
}
