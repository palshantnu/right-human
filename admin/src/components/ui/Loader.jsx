export function Loader({ size = 'md', label = 'Loading…', fullScreen = false }) {
  const sizes = { sm: 'h-4 w-4 border-2', md: 'h-8 w-8 border-[3px]', lg: 'h-12 w-12 border-4' };
  const spinner = (
    <div role="status" className="flex flex-col items-center gap-3">
      <span className={`${sizes[size]} animate-spin rounded-full border-slate-300 border-t-brand-600`} />
      <span className="sr-only">{label}</span>
    </div>
  );
  if (!fullScreen) return spinner;
  return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
}
