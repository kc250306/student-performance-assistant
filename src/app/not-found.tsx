import Link from "next/link";
export default function NotFound() {
  return <div className="card"><h1>Not found</h1><p className="sub">That student or page does not exist.</p><Link className="btn" href="/students">Back to students</Link></div>;
}
