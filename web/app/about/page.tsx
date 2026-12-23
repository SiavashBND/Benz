import content from '@/lib/content.json';

export default function About() {
  return (
    <section className="page">
      <h1>درباره ما</h1>
      {content.about.map((t) => (
        <p key={t} className="box">
          {t}
        </p>
      ))}
    </section>
  );
}
