import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import StatTile from '../../components/common/StatTile';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import SubmissionReviewModal from '../talent/SubmissionReviewModal';
import { useAuth } from '../../context/AuthContext';
import {
  dashStats, needsYou, stalled, schedule, weekChart, weekCaption, recentActivity,
} from '../../mock/dashboard';

export default function Dashboard() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const user = auth?.user;
  const isAgent = user?.type === 'agent';
  const maxWeek = Math.max(...weekChart.map((d) => d.value));

  const [approvalStats, setApprovalStats] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [reviewRecord, setReviewRecord] = useState(null);

  const loadApprovals = useCallback(() => {
    const params = new URLSearchParams({ submission_status: 'pending_review', limit: '5' });
    if (isAgent && user?.id) params.set('agent_id', user.id);

    fetch(`/api/workflow-approvals?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.stats) setApprovalStats(data.stats);
        setPendingApprovals(Array.isArray(data.submissions) ? data.submissions : []);
      })
      .catch(() => {});
  }, [isAgent, user?.id]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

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
              <h3 className="card-title fw-bold">
                Workflow Approvals
                {approvalStats ? ` (${approvalStats.pendingApprovals} pending)` : ''}
              </h3>
              <div className="card-toolbar">
                <span
                  className="fs-7 fw-semibold link-primary"
                  role="button"
                  onClick={() => navigate('/workflow-approvals')}
                >
                  View all approvals
                </span>
              </div>
            </div>
            <div className="card-body pt-2">
              {approvalStats && (
                <div className="d-flex gap-3 flex-wrap mb-3 pb-3 border-bottom border-secondary border-opacity-25 fs-7">
                  <span>Assigned talents: <strong>{approvalStats.totalAssignedTalents}</strong></span>
                  <span>Pending: <strong className="text-warning">{approvalStats.pendingApprovals}</strong></span>
                  <span>Approved: <strong className="text-success">{approvalStats.approvedSubmissions}</strong></span>
                  <span>Rejected: <strong className="text-danger">{approvalStats.rejectedSubmissions}</strong></span>
                  <span>Changes req: <strong className="text-info">{approvalStats.changesRequested}</strong></span>
                  <span>Overdue: <strong className="text-danger">{approvalStats.overdueSubmissions}</strong></span>
                </div>
              )}
              {pendingApprovals.length === 0 ? (
                <div className="text-muted fs-7 py-3">No pending talent workflow submissions to review.</div>
              ) : (
                pendingApprovals.map((item) => (
                  <div
                    key={item.id}
                    className="d-flex align-items-center py-3 border-bottom border-secondary border-opacity-25"
                  >
                    <Avatar name={item.talent?.full_name || 'Talent'} size={38} className="me-3" />
                    <div className="flex-grow-1">
                      <div className="fw-semibold text-dark">{item.title}</div>
                      <div className="text-muted fs-7">
                        {item.talent?.full_name || 'Talent'} · {item.workflow?.name || 'Workflow'}
                      </div>
                    </div>
                    <Badge tone="warning" className="me-3">{item.submission_status?.replace('_', ' ')}</Badge>
                    <button
                      type="button"
                      className="btn btn-sm btn-light-primary"
                      onClick={() => setReviewRecord(item)}
                    >
                      Review
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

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

      <SubmissionReviewModal
        open={!!reviewRecord}
        record={reviewRecord}
        onClose={() => setReviewRecord(null)}
        onReviewed={() => loadApprovals()}
      />
    </div>
  );
}
