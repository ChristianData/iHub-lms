"use client";

import { useEffect } from "react";

export function FormLoadingGuard() {
  useEffect(() => {
    const pendingForms = new WeakSet<HTMLFormElement>();

    function onSubmit(event: SubmitEvent) {
      const form = event.target instanceof HTMLFormElement ? event.target : null;
      if (!form) return;

      if (pendingForms.has(form)) {
        event.preventDefault();
        return;
      }

      pendingForms.add(form);
      const submitter = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
      const buttons = Array.from(form.querySelectorAll<HTMLButtonElement>('button[type="submit"], button:not([type])'));

      window.setTimeout(() => {
        buttons.forEach((button) => {
          button.disabled = true;
          button.setAttribute("aria-busy", "true");
        });

        if (submitter) {
          submitter.dataset.originalText = submitter.textContent || "";
          submitter.textContent = "Working...";
        }
      }, 0);
    }

    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);

  return null;
}
