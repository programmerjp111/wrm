import { useState } from 'react';
import Avatar from '../../components/common/Avatar';
import { threads, conversation } from '../../mock/messages';

export default function Messages() {
  const [activeId, setActiveId] = useState(threads[0].id);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(conversation);
  const active = threads.find((t) => t.id === activeId);

  function handleSend() {
    if (!draft.trim()) return;
    setMessages((m) => [...m, { from: 'me', text: draft.trim(), time: 'Just now' }]);
    setDraft('');
  }

  return (
    <div className="card" style={{ height: '75vh' }}>
      <div className="d-flex h-100">
        <div className="border-end border-secondary border-opacity-25" style={{ width: 320, flex: '0 0 320px' }}>
          <div className="p-4 border-bottom border-secondary border-opacity-25">
            <input type="text" className="form-control form-control-solid" placeholder="Search messages" />
          </div>
          <div className="overflow-auto" style={{ height: 'calc(75vh - 73px)' }}>
            {threads.map((t) => (
              <div
                key={t.id}
                role="button"
                onClick={() => setActiveId(t.id)}
                className={`d-flex align-items-center gap-3 p-4 border-bottom border-secondary border-opacity-25 ${activeId === t.id ? 'bg-light-primary' : ''}`}
                style={{ cursor: 'pointer' }}
              >
                <Avatar name={t.name} size={40} />
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex justify-content-between gap-2">
                    <span className={`fs-7 text-truncate ${t.unread ? 'fw-bold text-dark' : 'fw-semibold text-gray-700'}`}>{t.name}</span>
                    <span className="fs-9 text-muted flex-shrink-0">{t.when}</span>
                  </div>
                  <div className="fs-8 text-muted text-truncate">{t.preview}</div>
                </div>
                {t.unread && <span className="bullet bullet-dot bg-primary"></span>}
              </div>
            ))}
          </div>
        </div>

        <div className="d-flex flex-column flex-grow-1">
          <div className="d-flex align-items-center gap-3 p-4 border-bottom border-secondary border-opacity-25">
            <Avatar name={active.name} size={40} />
            <span className="fw-bold text-dark">{active.name}</span>
          </div>

          <div className="flex-grow-1 overflow-auto p-4 d-flex flex-column gap-3">
            {messages.map((m, i) => (
              <div key={i} className={`d-flex ${m.from === 'me' ? 'justify-content-end' : 'justify-content-start'}`}>
                <div
                  className={`p-3 rounded-3 ${m.from === 'me' ? 'bg-primary text-white' : 'bg-light-secondary text-dark'}`}
                  style={{ maxWidth: '65%' }}
                >
                  <div className="fs-7">{m.text}</div>
                  <div className={`fs-9 mt-1 ${m.from === 'me' ? 'text-white opacity-75' : 'text-muted'}`}>{m.time}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="d-flex gap-2 p-4 border-top border-secondary border-opacity-25">
            <input
              type="text"
              className="form-control"
              placeholder="Type a message…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button type="button" className="btn btn-primary" onClick={handleSend}>Send</button>
          </div>
        </div>
      </div>
    </div>
  );
}
