"use client";

import { useEffect, useState } from "react";
import { pembukaOrientation } from "@/lib/i18n/id-pembuka";
import { useGameStore } from "@/lib/store/game-store";
import {
  PixelButton,
  PixelIcon,
} from "./ui/PixelUI";

export function OrientationGuard() {
  const portraitDismissed = useGameStore((s) => s.portraitDismissed);
  const dismissPortraitWarning = useGameStore((s) => s.dismissPortraitWarning);

  const [isNarrowPortrait, setIsNarrowPortrait] = useState(false);

  useEffect(() => {
    const evaluateOrientation = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsNarrowPortrait(h > w && w < 900);
    };

    evaluateOrientation();
    window.addEventListener("resize", evaluateOrientation);
    window.addEventListener("orientationchange", evaluateOrientation);
    return () => {
      window.removeEventListener("resize", evaluateOrientation);
      window.removeEventListener("orientationchange", evaluateOrientation);
    };
  }, []);

  const visible = isNarrowPortrait && !portraitDismissed;

  if (!visible) return null;

  return (
    <div
      data-ui-modal="true"
      className="px-bg-lobby px-safe-pad px-masuk-pudar fixed inset-0 z-(--z-orientasi) flex items-center justify-center p-3"
    >
      <div className="px-panel-slate w-full max-w-sm p-3 text-left text-[var(--px-paper)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-[var(--px-ink)] pb-2.5">
          <div className="px-inset-dark flex h-12 w-12 shrink-0 items-center justify-center">
            <PixelIcon name="rotate" size={24} />
          </div>
          <h2 className="text-base font-bold leading-snug text-[var(--px-paper)]">
            {pembukaOrientation.title}
          </h2>
        </div>

        <p className="mb-3 text-sm leading-relaxed text-[var(--px-sterile)]">
          {pembukaOrientation.description}
        </p>

        <PixelButton
          variant="primary"
          sfxCue="confirm"
          onClick={dismissPortraitWarning}
          className="w-full text-sm"
        >
          <span>{pembukaOrientation.continueAnyway}</span>
        </PixelButton>
      </div>
    </div>
  );
}
