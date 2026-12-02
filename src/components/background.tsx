export function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#faf5ff_0%,_#fdf4ff_40%,_#fffbeb_100%)]" />
      <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-violet-300/40 blur-3xl animate-blob" />
      <div className="absolute top-40 -right-24 size-[26rem] rounded-full bg-pink-300/40 blur-3xl animate-blob [animation-delay:-6s]" />
      <div className="absolute -bottom-40 left-1/4 size-[30rem] rounded-full bg-amber-200/50 blur-3xl animate-blob [animation-delay:-12s]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(124,58,237,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(124,58,237,0.05)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
    </div>
  );
}
