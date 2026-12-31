export function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora-blob aurora-blob--violet" />
      <div className="aurora-blob aurora-blob--cyan" />
      <div className="aurora-blob aurora-blob--fuchsia" />
      <div className="absolute inset-0 dot-grid opacity-40" />
    </div>
  );
}
