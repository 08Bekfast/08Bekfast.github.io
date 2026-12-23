import { Desktop } from "@/components/os/desktop";
import { projects } from "@/data/projects";
import { site } from "@/lib/site";

export default function Page() {
  return (
    <>
      <Desktop />
      {/* The desktop is built in the browser; this is what search engines and script-free readers get. */}
      <noscript>
        <main style={{ position: "relative", background: "#fff", maxWidth: 680, margin: "0 auto", padding: 24, lineHeight: 1.6 }}>
          <h1>{site.name}</h1>
          <p>{site.role}. {site.degree}.</p>
          <p><a href={site.github}>GitHub</a></p>
          {projects.map((p) => (
            <section key={p.slug}>
              <h2>{p.title}</h2>
              <p>{p.summary}</p>
              <p>{p.overview}</p>
            </section>
          ))}
        </main>
      </noscript>
    </>
  );
}
