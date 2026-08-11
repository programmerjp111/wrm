export default function PageHeader({ title, description, actions }) {
  return (
    <div className="d-flex align-items-end flex-wrap gap-3 mb-6">
      <div>
        <h1 className="fs-3 fw-bold text-dark mb-1">{title}</h1>
        {description && <div className="text-muted fs-7">{description}</div>}
      </div>
      {actions && <div className="ms-auto d-flex align-items-center gap-2">{actions}</div>}
    </div>
  );
}
