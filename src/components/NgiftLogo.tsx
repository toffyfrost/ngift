interface NgiftLogoProps {
  className?: string;
}

export function NgiftLogo({ className = 'h-9 w-auto' }: NgiftLogoProps) {
  return (
    <img
      src="/ngift-logo.svg"
      alt="ngift"
      className={`select-none object-contain ${className}`}
      draggable={false}
    />
  );
}
