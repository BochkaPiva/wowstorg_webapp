"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Launch } from "./_ui/Playroom";
import { useAuth } from "@/app/providers";

export default function Home() {
  const router = useRouter();
  const { state } = useAuth();

  useEffect(() => {
    if (state.status === "authenticated") router.replace("/home");
    if (state.status === "anonymous") router.replace("/login");
  }, [router, state.status]);

  return <Launch label="Проверяем сессию" />;
}
