"use client";

import { LazyMotion } from "framer-motion";
import type { ReactNode } from "react";

const muatFiturAnimasi = () =>
  import("@/lib/motion-features").then((x) => x.default);

/**
 * Pembungkus LazyMotion terpisah untuk layar lanjut (Setup, Playing, Modal)
 * sehingga framer-motion tidak masuk JS awal layar pembuka & menu.
 */
export function MotionHost({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={muatFiturAnimasi} strict>
      {children}
    </LazyMotion>
  );
}
