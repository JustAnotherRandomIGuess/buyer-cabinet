import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'quiet';

const VARIANTS: Record<Variant, string> = {
  primary: 'border-accent bg-accent text-white hover:bg-accent-dark',
  secondary: 'border-[#8b97a7] bg-white text-ink hover:bg-page',
  quiet: 'border-transparent text-accent underline underline-offset-4 hover:text-accent-dark',
};

/** Общий вид для кнопок и ссылок, которые выглядят как кнопки. */
export const buttonClass = (variant: Variant) =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-center font-medium disabled:opacity-60 ${VARIANTS[variant]}`;

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${buttonClass(variant)} ${className}`} {...props} />;
}
