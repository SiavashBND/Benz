import content from '@/lib/content.json';

export default function Contact() {
  return (
    <section className="page">
      <h1>تماس با ما</h1>
      {content.contact.map(([title, value]) => (
        <div key={title} className="box">
          <h2>{title}</h2>
          <p>{value}</p>
        </div>
      ))}
    </section>
  );
}
