import { useEffect, useState } from "react";
import { isAnonymous, markPromptShown, shouldPromptSave } from "@/lib/account";
import { useContinueReading, useReadingSession } from "@/hooks/use-reading-data";
import { SavePlaceSheet } from "./save-place-sheet";

/** Primeira pausa: quem leu sem conta e volta ao Início recebe o convite, no máximo 1 vez por semana. */
export function SavePlacePrompt() {
  const { session } = useReadingSession();
  const reading = useContinueReading();
  const [open, setOpen] = useState(false);
  const eligible = isAnonymous(session) && (reading.data?.length ?? 0) > 0;
  useEffect(() => {
    if (!eligible || !shouldPromptSave()) return;
    const timer = window.setTimeout(() => { markPromptShown(); setOpen(true); }, 1200);
    return () => window.clearTimeout(timer);
  }, [eligible]);
  return <SavePlaceSheet open={open} onOpenChange={setOpen} />;
}
