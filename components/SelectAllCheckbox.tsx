"use client";

export function SelectAllCheckbox({ selector, label }: { selector: string; label: string }) {
  return (
    <input
      aria-label={label}
      type="checkbox"
      onChange={(event) => {
        document.querySelectorAll<HTMLInputElement>(selector).forEach((checkbox) => {
          checkbox.checked = event.currentTarget.checked;
        });
      }}
    />
  );
}
