import type { TextareaHTMLAttributes } from "react";

type TextareaProps =
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    hasError?: boolean;
  };

export function Textarea({
  hasError = false,
  className = "",
  ...props
}: TextareaProps) {
  return (
    <textarea
      className={`cocihub-field cocihub-field--textarea ${hasError ? "cocihub-field--error" : ""} ${className}`}
      aria-invalid={hasError || undefined}
      {...props}
    />
  );
}