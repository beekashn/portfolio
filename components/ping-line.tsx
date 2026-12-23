export function PingLine({ children }: { children: string }) {
  // Keep a single readable sentence for screen readers and reserve every letter's space.
  return (
    <>
      <span className="sr-only select-none">{children}</span>
      <span key={children} className="ping-line" aria-hidden="true">
        {Array.from(children, (letter, index) => (
          <span key={index} style={{ animationDelay: `${index * 32}ms` }}>{letter}</span>
        ))}
      </span>
    </>
  );
}
