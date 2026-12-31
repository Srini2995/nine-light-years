import { Top } from "@/components/Top";

export const metadata = { title: "Lost in space", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="lost">
      <Top />
      <main id="main" style={{ display: "grid", gap: 22 }}>
        <h1>Nothing here</h1>
        <p style={{ maxWidth: "34rem", fontSize: "1.1875rem" }}>Most of space is empty, and so is this address. The nearest thing is the home page.</p>
        <p className="row"><a className="btn" href="/">Take the trip</a><a className="btn" href="/work">See my work</a></p>
      </main>
    </div>
  );
}
