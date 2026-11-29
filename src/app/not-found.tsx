import Link from "next/link";
export default function NotFound() {
  return (
    <div style={{ maxWidth: 520, margin: "40px 0" }}>
      <h1>Page not found</h1>
      <p className="sub" style={{ marginBottom: 20 }}>That student or page doesn&apos;t exist.</p>
      <Link className="btn" href="/students">Back to students</Link>
    </div>
  );
}
