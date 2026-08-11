import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import { todoTabs, tasks, queue, reminderStages, unreadMessages } from '../../mock/tasks';

export default function Tasks() {
  const [activeTab, setActiveTab] = useState('all');

  const visibleTasks = activeTab === 'all' ? tasks : tasks.filter((t) => t.category === activeTab);

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Only your assigned talent · org view lives in Org pipeline"
      />

      <ul className="nav nav-pills mb-6">
        {todoTabs.map((tab) => (
          <li className="nav-item" key={tab.key}>
            <button
              type="button"
              className={`nav-link btn btn-sm ${activeTab === tab.key ? 'btn-dark' : 'btn-light'} me-2`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label} {tab.count}
            </button>
          </li>
        ))}
      </ul>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-body">
              {visibleTasks.length === 0 && (
                <div className="text-muted text-center py-8">No tasks in this category</div>
              )}
              {visibleTasks.map((t) => (
                <div
                  key={t.title}
                  className="d-flex align-items-center py-3 border-bottom border-secondary border-opacity-25"
                >
                  <span
                    className={`symbol symbol-40px symbol-circle me-3 d-flex align-items-center justify-content-center fw-bold bg-light-${t.tone === 'muted' ? 'secondary' : t.tone === 'pink' ? 'danger' : t.tone}`}
                  >
                    {t.icon}
                  </span>
                  <div className="flex-grow-1">
                    <div className="fw-semibold text-dark">{t.title}</div>
                    <div className="text-muted fs-7">{t.sub}</div>
                  </div>
                  <span className={`fs-7 fw-semibold me-3 text-${t.dueTone === 'muted' ? 'muted' : t.dueTone}`}>
                    {t.due}
                  </span>
                  <button type="button" className="btn btn-sm btn-light me-2">Open</button>
                  <button type="button" className="btn btn-sm btn-light-primary">{t.action}</button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Your Queue</h3>
            </div>
            <div className="card-body pt-2">
              {queue.map((q) => (
                <div key={q.label} className="d-flex justify-content-between py-2">
                  <span className="text-muted fs-7">{q.label}</span>
                  <span className="fw-bold text-dark">{q.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Send a Reminder</h3>
            </div>
            <div className="card-body pt-2">
              <select className="form-select form-select-solid mb-4">
                {reminderStages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button type="button" className="btn btn-primary w-100">Send reminder</button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Unread Talent Messages</h3>
            </div>
            <div className="card-body pt-2">
              {unreadMessages.map((m) => (
                <div key={m.name} className="mb-3">
                  <div className="fw-semibold text-dark fs-7">{m.name}</div>
                  <div className="text-muted fs-8">{m.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
