import { person } from '../content.ts';
import { ui } from '../lib/prefs.ts';
import { Clock } from './Clock.tsx';
import { CopyEmail } from './CopyEmail.tsx';

export function Contact() {
  return (
    <footer className="contact" id="contact" data-stop="home" data-component="Contact">
      <div className="wrap contact-main">
        <h2>Let’s build something.</h2>
        <p>I’m looking for software engineering internships.</p>
        <CopyEmail large />
      </div>
      <div className="wrap contact-foot">
        <ul><li><a className="button primary" href={person.resume} download>Download resume</a></li><li><a className="text-link" href={person.github} target="_blank" rel="noreferrer">GitHub</a></li><li><a className="text-link" href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li></ul>
        <p><Clock /></p>
        <button className="text-button" onClick={() => ui.set({ hood: true })}>How this site works</button>
        <a className="text-link" href="#home">Back to top</a>
      </div>
    </footer>
  );
}
