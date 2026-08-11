import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatTile from '../../components/common/StatTile';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import {
  dashStats, needsYou, stalled, schedule, weekChart, weekCaption, recentActivity,
} from '../../mock/dashboard';

export default function Dashboard() {
  const navigate = useNavigate();
  const maxWeek = Math.max(...weekChart.map((d) => d.value));

  return (
    <div>
      <PageHeader
        title="Good morning, Holly"
        description="Thursday, 6 August · 9 things need you today across 48 talent"
        actions={
          <>
            <select className="form-select form-select-solid w-auto" defaultValue="mine">
              <option value="mine">My talent</option>
              <option value="division">My division</option>
              <option value="agency">Whole agency</option>
            </select>
            <button type="button" className="btn btn-primary">Send bulk reminder</button>
          </>
        }
      />

      <div className="row g-4 mb-6">
        {dashStats.map((s) => (
          <div className="col-sm-6 col-lg-3" key={s.label}>
            <StatTile label={s.label} value={s.value} delta={s.delta} tone={s.tone} />
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Needs You Today</h3>
              <div className="card-toolbar">
                <span
                  className="fs-7 fw-semibold link-primary"
                  role="button"
                  onClick={() => navigate('/tasks')}
                >
                  View all tasks
                </span>
              </div>
            </div>
            <div className="card-body pt-2">
              {needsYou.map((item) => (
                <div
                  key={item.name + item.title}
                  className="d-flex align-items-center py-3 border-bottom border-secondary border-opacity-25"
                >
                  <Avatar name={item.name} size={40} className="me-3" />
                  <div className="flex-grow-1">
                    <div className="fw-semibold text-dark">{item.title}</div>
                    <div className="text-muted fs-7">{item.name} · {item.sub}</div>
                  </div>
                  <Badge tone="primary" className="me-3">{item.type}</Badge>
                  <span className={`fs-7 fw-semibold me-3 text-${item.tone === 'muted' ? 'muted' : item.tone}`}>
                    {item.age}
                  </span>
                  <button type="button" className="btn btn-sm btn-light-primary">{item.action}</button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Stalled Talent</h3>
            </div>
            <div className="card-body pt-2">
              {stalled.map((item) => (
                <div
                  key={item.name}
                  className="d-flex align-items-center py-3 border-bottom border-secondary border-opacity-25"
                  role="button"
                  onClick={() => navigate('/talent')}
                >
                  <Avatar name={item.name} size={40} className="me-3" />
                  <div className="flex-grow-1">
                    <div className="fw-semibold text-dark">{item.name}</div>
                    <div className="text-muted fs-7">{item.division} · {item.blocker}</div>
                  </div>
                  <span className={`fs-7 fw-semibold me-3 text-${item.tone}`}>{item.days} days</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-light me-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Remind
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-light"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Push
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">Today's Schedule</h3>
            </div>
            <div className="card-body pt-2">
              {schedule.map((s) => (
                <div key={s.time + s.title} className="d-flex mb-4">
                  <div className="fw-bold text-primary me-3" style={{ minWidth: 46 }}>{s.time}</div>
                  <div>
                    <div className="fw-semibold text-dark fs-7">{s.title}</div>
                    <div className="text-muted fs-8">{s.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card mb-4">
            <div className="card-header">
              <h3 className="card-title fw-bold">This Week</h3>
            </div>
            <div className="card-body pt-2">
              <div className="d-flex align-items-end gap-2" style={{ height: 90 }}>
                {weekChart.map((d) => (
                  <div key={d.day} className="d-flex flex-column align-items-center flex-grow-1">
                    <div
                      className="bg-primary rounded-top w-100"
                      style={{ height: `${(d.value / maxWeek) * 70}px` }}
                    ></div>
                    <div className="fs-9 text-muted mt-1">{d.day}</div>
                  </div>
                ))}
              </div>
              <div className="fs-7 fw-semibold text-dark mt-3">
                {weekCaption.total} <span className="text-success">{weekCaption.delta}</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title fw-bold">Recent Activity</h3>
            </div>
            <div className="card-body pt-2">
              {recentActivity.map((a, i) => (
                <div key={i} className="d-flex flex-column mb-3">
                  <span className="fs-7 text-dark">{a.text}</span>
                  <span className="fs-9 text-muted">{a.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
