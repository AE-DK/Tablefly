"use client";

import { useActionState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { VenueHeader } from "@/components/venue-header";
import { shrinkLogo } from "@/lib/logo-client";
import { deleteLogo, saveLogo, type LogoState } from "./actions";

export function LogoForm({
  venueId,
  venueName,
  logoVersion,
}: {
  venueId: string;
  venueName: string;
  logoVersion: number | undefined;
}) {
  // The browser shrinks the image first (decision 25); the server checks the result again
  const [state, action, pending] = useActionState(
    async (prev: LogoState, formData: FormData): Promise<LogoState> => {
      const logo = await shrinkLogo(formData.get("logo"));
      if (!logo.ok) return { error: logo.error };
      formData.set("logo", logo.file);
      return saveLogo(prev, formData);
    },
    undefined,
  );
  const [, remove, removing] = useActionState(deleteLogo, undefined);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        Logoet vises sammen med stedets navn på holdenes telefoner og på
        storskærmen. PNG, JPEG eller WebP. Store billeder gøres automatisk mindre.
      </p>
      <VenueHeader
        venueId={venueId}
        name={venueName}
        logoVersion={logoVersion}
      />
      {state && "error" in state && <Notice tone="error">{state.error}</Notice>}
      {state && "saved" in state && <Notice tone="info">Logoet er gemt.</Notice>}
      <form action={action} className="flex flex-col gap-3">
        <input
          type="file"
          name="logo"
          accept="image/png,image/jpeg,image/webp"
          required
          aria-label="Logo"
          className="text-sm"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Gemmer..." : logoVersion ? "Skift logo" : "Gem logo"}
        </Button>
      </form>
      {logoVersion !== undefined && (
        <form action={remove}>
          <Button type="submit" variant="secondary" disabled={removing}>
            Fjern logo
          </Button>
        </form>
      )}
    </div>
  );
}
