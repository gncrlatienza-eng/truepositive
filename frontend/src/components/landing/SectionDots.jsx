import { useEffect, useState } from "react";

// Desktop-only dot column on the right edge: shows which full-screen section
// is in view and jumps to one on click. Hidden on small screens by CSS,
// where sections scroll normally.
export default function SectionDots({ sections }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      // A section counts as current once it fills the middle of the screen.
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  const go = (id) => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <nav className="lp-dots" aria-label="Page sections">
      <ul>
        {sections.map(({ id, label }) => (
          <li key={id}>
            <button
              type="button"
              className={active === id ? "is-active" : undefined}
              aria-current={active === id ? "true" : undefined}
              aria-label={label}
              title={label}
              onClick={() => go(id)}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
