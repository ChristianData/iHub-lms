import Link from "next/link";

export function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-logo" aria-hidden="true" />
      <span className="brand-text">iHub LMS</span>
    </Link>
  );
}
