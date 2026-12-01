// TEAM 1: keep page titles and primary actions consistent.
export default function PageHeader({ eyebrow, title, description, action, aside }) {
  return (
    <header className="page-header">
      <div className="page-header-copy">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {(action || aside) && <div className="page-header-action">{action || aside}</div>}
    </header>
  );
}
