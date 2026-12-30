import { experience, projects } from '../content.ts';

export const Projects = () => (
  <section id="projects" aria-label="Projects">
    {projects.map((p) => (
      <article className="stop" id={p.id} key={p.id} data-stop={p.id} aria-labelledby={`${p.id}-title`}>
        <div className="card">
          <h2 id={`${p.id}-title`}>{p.name}</h2>
          <p>{p.text}</p>
          <p className="stack">{p.stack.join(', ')}</p>
        </div>
      </article>
    ))}
  </section>
);

export const Experience = () => (
  <section className="stop" id="experience" data-stop="home" aria-labelledby="experience-title">
    <div className="card">
      <h2 id="experience-title">Experience</h2>
      {experience.map((e) => (
        <div className="role" key={e.place}>
          <h3>{e.place}</h3>
          <p className="stack">{e.role}, {e.dates}</p>
          <p>{e.text}</p>
        </div>
      ))}
    </div>
  </section>
);
