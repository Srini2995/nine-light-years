import { profile } from "@/content/profile";

export function Foot({ title = "Tell me what you're building." }: { title?: string }) {
  return (
    <footer className="foot" id="contact">
      <h2>{title}</h2>
      <p className="foot-links">
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <a href={profile.linkedin} rel="me noopener">LinkedIn</a>
        <a href={profile.github} rel="me noopener">GitHub</a>
        <a href={profile.resume}>Resume</a>
      </p>
      <small>
        Star positions come from the HYG database (CC BY-SA 4.0). Maps of Earth and the Moon come from NASA imagery and Solar System Scope (CC BY 4.0). Every other picture is drawn by this site&apos;s own code.
      </small>
    </footer>
  );
}
