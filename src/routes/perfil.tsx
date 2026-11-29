import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/bookshelf/app-shell";
import { SavePlaceSheet } from "@/components/bookshelf/save-place-sheet";
import { Button } from "@/components/ui/button";
import { useReadingSession } from "@/hooks/use-reading-data";
import { isAnonymous, signOut } from "@/lib/account";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/perfil")({
  head: () => pageHead("Perfil", "Seu perfil de leitura no BookShelf."),
  component: ProfilePage,
});

function ProfilePage() {
  const { ready, session } = useReadingSession();
  const [sheet, setSheet] = useState(false);
  const anonymous = !session || isAnonymous(session);
  const pendingEmail = session?.user.new_email;
  return <AppShell active="Perfil"><div className="space-y-8">
    <h1 className="font-display text-2xl font-semibold">Perfil</h1>
    <section aria-labelledby="account-heading" className="rounded-card border border-line bg-surface p-5">
      <h2 id="account-heading" className="mb-2 font-sans text-sm font-semibold">Conta</h2>
      {!ready ? <div role="status" aria-label="Carregando conta" className="h-16 rounded-md bg-line motion-safe:animate-pulse" />
        : anonymous ? <div className="space-y-4">
          <p className="text-[15px] leading-relaxed">Seu lugar está salvo só neste aparelho.</p>
          {pendingEmail && <p role="status" className="text-[13px] text-ink-muted">Falta confirmar <strong className="text-ink">{pendingEmail}</strong>: toque no link que enviamos.</p>}
          <Button variant="primary" className="w-full sm:w-auto" onClick={() => setSheet(true)}>Salve seu lugar</Button>
        </div>
        : <div className="space-y-4">
          <p className="text-[15px]">{session?.user.email ?? "Conta conectada"}</p>
          <p className="text-[13px] text-ink-muted">Sua estante e seu progresso acompanham você em qualquer aparelho.</p>
          <Button variant="ghost" className="px-0 text-danger" onClick={() => void signOut()}>Sair da conta</Button>
        </div>}
    </section>
    <SavePlaceSheet open={sheet} onOpenChange={setSheet} />
  </div></AppShell>;
}
