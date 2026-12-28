import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page pt-24">
      <h1 className="display text-6xl">Nothing here.</h1>
      <p className="mt-6 text-sand">Mysterious, but not useful.</p>
      <Link href="/" className="quiet mt-6">Go home</Link>
    </div>
  );
}
