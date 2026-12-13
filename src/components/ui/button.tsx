import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "tertiary" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || isLoading);

  return (
    <button
      {...props}
      type={type}
      disabled={isDisabled}
      aria-disabled={isDisabled || props["aria-disabled"]}
      aria-busy={isLoading || props["aria-busy"]}
      className={`cocihub-button cocihub-button--${variant} cocihub-button--${size} ${className}`}
    >
      {isLoading && <span className="cocihub-button-spinner" aria-hidden="true" />}
      <span className="cocihub-button-label">{isLoading ? "Cargando..." : children}</span>
    </button>
  );
}
