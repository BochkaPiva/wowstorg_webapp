"use client";
import { AppShell } from "../_ui/AppShell";
import { useAuth } from "../providers";
import { Room } from "./Room";

export default function DinoPage() {
  const { state } = useAuth();
  return (
    <AppShell title="Мой Дино">
      {state.status === "authenticated" && (
        <div data-dino="room">
          <Room
            key={state.user.id}
            user={state.user.id}
            role={state.user.role}
          />
        </div>
      )}
    </AppShell>
  );
}
