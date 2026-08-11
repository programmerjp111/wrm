import { useMemo, useState } from 'react';

export default function DataTable({
  columns,
  data,
  searchable = false,
  searchKeys = [],
  searchPlaceholder = 'Search',
  pageSize = 10,
  emptyLabel = 'No records found',
  onRowClick,
}) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const term = search.trim().toLowerCase();
    return data.filter((row) =>
      searchKeys.some((key) => String(row[key] ?? '').toLowerCase().includes(term))
    );
  }, [data, search, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      {searchable && (
        <div className="d-flex align-items-center position-relative mb-5">
          <i className="ki-duotone ki-magnifier fs-3 position-absolute ms-4">
            <span className="path1"></span>
            <span className="path2"></span>
          </i>
          <input
            type="text"
            className="form-control form-control-solid w-250px ps-12"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      )}

      <div className="table-responsive">
        <table className="table align-middle table-row-dashed fs-6 gy-4">
          <thead>
            <tr className="text-start text-muted fw-bold fs-7 text-uppercase gs-0">
              {columns.map((col) => (
                <th key={col.key} className={col.headerClassName}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-600 fw-semibold">
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="text-center text-muted py-8">
                  {emptyLabel}
                </td>
              </tr>
            )}
            {pageRows.map((row, i) => (
              <tr
                key={row.id ?? i}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                style={onRowClick ? { cursor: 'pointer' } : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key} className={col.className}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length > pageSize && (
        <div className="d-flex flex-stack flex-wrap pt-5">
          <div className="fs-7 fw-semibold text-gray-600">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} entries
          </div>
          <ul className="pagination">
            <li className={`page-item previous ${currentPage === 1 ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <i className="previous"></i>
              </button>
            </li>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <li key={n} className={`page-item ${n === currentPage ? 'active' : ''}`}>
                <button className="page-link" onClick={() => setPage(n)}>{n}</button>
              </li>
            ))}
            <li className={`page-item next ${currentPage === totalPages ? 'disabled' : ''}`}>
              <button className="page-link" onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <i className="next"></i>
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
