"use client";

import type React from "react";

type ConfirmSubmitButtonProps = {
  children: React.ReactNode;
  className?: string;
  message: string;
  name?: string;
  value?: string;
  disabled?: boolean;
};

export function ConfirmSubmitButton({
  children,
  className,
  message,
  name,
  value,
  disabled = false
}: ConfirmSubmitButtonProps) {
  const optionalProps = {
    ...(name ? { name } : {}),
    ...(value ? { value } : {})
  };

  return (
    <button
      className={className}
      disabled={disabled}
      onClick={(event) => {
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      }}
      type="submit"
      suppressHydrationWarning
      {...optionalProps}
    >
      {children}
    </button>
  );
}
