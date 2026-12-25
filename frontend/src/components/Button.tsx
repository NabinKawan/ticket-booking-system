import type { ComponentProps } from 'react';

interface ButtonProps extends ComponentProps<'button'> {}

export function Button({ className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-lg font-bold disabled:cursor-not-allowed disabled:opacity-40 bg-gray-200 ${className}`}
      {...props}
    ></button>
  );
}
