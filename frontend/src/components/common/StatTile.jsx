export default function StatTile({ label, value, delta, tone = 'primary' }) {
  return (
    <div className="card card-flush h-100">
      <div className="card-body d-flex flex-column justify-content-between">
        <div className="text-gray-500 fw-semibold fs-7 mb-2">{label}</div>
        <div className="d-flex align-items-end justify-content-between">
          <span className="fs-2 fw-bold text-dark">{value}</span>
          {delta && (
            <span className={`badge badge-light-${tone} fw-bold`}>{delta}</span>
          )}
        </div>
      </div>
    </div>
  );
}
