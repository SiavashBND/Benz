import content from '@/lib/content.json';

export default function Terms() {
  return (
    <section className="page">
      <h1>قوانین و مقررات فروش</h1>
      {content.terms.map(([title, body]) => (
        <div key={title} className="box">
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
      ))}
    </section>
  );
}
