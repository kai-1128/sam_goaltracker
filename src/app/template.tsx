/** Remounts on every navigation, which gives each page its quiet entrance. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="arrive">{children}</div>;
}
