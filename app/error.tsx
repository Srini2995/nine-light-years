"use client";
export default function Broken({ reset }: { reset: () => void }) {
  return (
    <main className="lost" id="main">
      <h1>That broke</h1>
      <p style={{ maxWidth: "34rem", fontSize: "1.1875rem" }}>Something on this page stopped working. Trying again usually fixes it.</p>
      <p className="row"><button type="button" className="btn" onClick={reset}>Try again</button><a className="btn" href="/work">See my work</a></p>
    </main>
  );
}
