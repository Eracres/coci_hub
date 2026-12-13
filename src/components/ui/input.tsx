import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  hasError?: boolean;
};

export function Input({
  hasError = false,
  className = "",
  ...props
}: InputProps) {
  return (
    <input
      className={`cocihub-field cocihub-field--input ${hasError ? "cocihub-field--error" : ""} ${className}`}
      aria-invalid={hasError || undefined}
      {...props}
    />
  );
}