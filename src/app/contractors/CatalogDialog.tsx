"use client";

import React from "react";
import { openDialog } from "../_ui/Mobile";
import styles from "./contractors.module.css";

/** Same catalog detail pattern as ItemModal: protected overlay, photo/content, bounded scroll. */
export function CatalogDialog({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    return openDialog(node);
  }, []);
  return <dialog ref={ref} className={styles.detailDialog} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }} onPointerDown={(event) => {
    if (event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose();
  }}><div className={styles.dialogContent}>{children}</div></dialog>;
}
