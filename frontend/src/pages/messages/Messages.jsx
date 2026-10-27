<<<<<<< HEAD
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
=======
import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import Avatar from '../../components/common/Avatar';
import EmojiPicker from 'emoji-picker-react';
import { useAuth } from '../../context/AuthContext';

export default function Messages() {
  const { auth } = useAuth();
  const me = auth?.user;

  const [threads, setThreads] = useState([]);
  const [unreadMap, setUnreadMap] = useState({});
  const [lastMsgMap, setLastMsgMap] = useState({}); // { rawId: { text, created_at } }
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [attachedFile, setAttachedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const fileInputRef = useRef(null);
  const emojiRef = useRef(null);
  const bottomRef = useRef(null);
  const messagesListRef = useRef(null);
  const pendingInitialScrollRef = useRef(false);
  const initialPositionedRef = useRef(false);
  const activeRef = useRef(null);

  const myType = me?.type || 'agent';

  function fetchUnread() {
    if (!me) return;
    fetch(`/api/messages/unread-per-sender?receiver_id=${me.id}&receiver_type=${myType}`)
      .then((r) => r.json())
      .then((data) => {
        if (data && typeof data === 'object') {
          const currentThread = activeRef.current;
          if (currentThread) delete data[currentThread.rawId];
          setUnreadMap(data);
        }
      })
      .catch(() => { });
  }

  function fetchLastMessages() {
    if (!me) return;
    fetch(`/api/messages/last-per-user?user_id=${me.id}&user_type=${myType}`)
      .then((r) => r.json())
      .then((data) => { if (data && typeof data === 'object') setLastMsgMap(data); })
      .catch(() => { });
  }

  // Fetch agents + admins list
  useEffect(() => {
    Promise.all([
      fetch('/api/agents').then((r) => r.json()),
      fetch('/api/auth/admins').then((r) => r.json()),
    ])
      .then(([apiAgents, apiAdmins]) => {
        const agentThreads = Array.isArray(apiAgents)
          ? apiAgents
            .filter((a) => !me || a.id !== me.id)
            .map((a) => ({
              id: `agent-${a.id}`,
              rawId: a.id,
              name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || 'Unnamed Agent',
              email: a.email || '',
              duty: a.duty?.name || '',
              division: a.division?.name || '',
              role: 'Agent',
              type: a.type || 'agent',
              isAgent: true,
              isAdmin: false,
              photo: a.profile_photo_url || null,
            }))
          : [];

        const adminThreads = Array.isArray(apiAdmins)
          ? apiAdmins
            .filter((a) => !me || a.id !== me.id)
            .map((a) => ({
              id: `admin-${a.id}`,
              rawId: a.id,
              name: `${a.first_name || ''} ${a.last_name || ''}`.trim() || 'Admin',
              email: a.email || '',
              duty: '',
              division: '',
              role: 'Admin',
              type: a.type || 'admin',
              isAgent: false,
              isAdmin: true,
              photo: a.profile_photo_url || null,
            }))
          : [];

        setThreads([...adminThreads, ...agentThreads]);
      })
      .catch(console.error)
      .finally(() => { setLoading(false); fetchUnread(); fetchLastMessages(); });
  }, [me]);

  // Poll unread counts + last messages every 10s
  useEffect(() => {
    const id = setInterval(() => { fetchUnread(); fetchLastMessages(); }, 10000);
    return () => clearInterval(id);
  }, [me]);

  const active = threads.find((t) => t.id === activeId) || null;
  activeRef.current = active;

  // Subscribe to messages for this user so conversations update without polling.
  useEffect(() => {
    if (!me) return undefined;

    const source = new EventSource(
      `/api/messages/events?user_id=${encodeURIComponent(me.id)}&user_type=${encodeURIComponent(myType)}`
    );

    source.onmessage = async (event) => {
      const incoming = JSON.parse(event.data);
      const currentThread = activeRef.current;
      const partnerId = String(incoming.sender_id) === String(me.id)
        ? incoming.receiver_id
        : incoming.sender_id;
      const isActiveConversation = currentThread
        && String(partnerId) === String(currentThread.rawId);

      setLastMsgMap((prev) => ({
        ...prev,
        [partnerId]: {
          text: incoming.text || (incoming.attachment_type !== 'none'
            ? `📎 ${incoming.attachment_name || 'Attachment'}`
            : ''),
          created_at: incoming.created_at,
        },
      }));

      if (isActiveConversation) {
        try {
          const params = new URLSearchParams({
            sender_id: me.id,
            sender_type: myType,
            receiver_id: currentThread.rawId,
            receiver_type: currentThread.type,
          });
          const response = await fetch(`/api/messages/conversation?${params}`);
          if (!response.ok) throw new Error(`Conversation request failed: ${response.status}`);
          const latestMessages = await response.json();
          setMessages(Array.isArray(latestMessages) ? latestMessages : [incoming]);
        } catch (error) {
          console.error('Realtime conversation refresh error:', error);
          setMessages((prev) => (
            prev.some((message) => String(message.id) === String(incoming.id))
              ? prev
              : [...prev, incoming]
          ));
        }
        if (String(incoming.receiver_id) === String(me.id)) {
          fetch('/api/messages/mark-read', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sender_id: incoming.sender_id,
              sender_type: incoming.sender_type,
              receiver_id: me.id,
              receiver_type: myType,
            }),
          }).catch(() => { });
        }
      } else if (String(incoming.receiver_id) === String(me.id)) {
        setUnreadMap((prev) => ({
          ...prev,
          [incoming.sender_id]: (prev[incoming.sender_id] || 0) + 1,
        }));
      }
    };

    source.onerror = () => {
      // EventSource automatically reconnects; polling remains as a fallback.
    };

    return () => source.close();
  }, [me, myType]);

  // Load conversation when active thread changes
  const loadConversation = useCallback(async (thread) => {
    if (!me || !thread) return;
    setMsgLoading(true);
    try {
      const params = new URLSearchParams({
        sender_id: me.id,
        sender_type: myType,
        receiver_id: thread.rawId,
        receiver_type: thread.type,
      });
      const res = await fetch(`/api/messages/conversation?${params}`);
      const data = await res.json();
      pendingInitialScrollRef.current = true;
      setMessages((currentMessages) => {
        const loadedMessages = Array.isArray(data) ? data : [];
        const byId = new Map(loadedMessages.map((message) => [String(message.id), message]));
        currentMessages
          .filter((message) => (
            [message.sender_id, message.receiver_id]
              .map(String)
              .includes(String(me.id))
            && [message.sender_id, message.receiver_id]
              .map(String)
              .includes(String(thread.rawId))
          ))
          .forEach((message) => byId.set(String(message.id), message));
        return [...byId.values()].sort((a, b) => (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ));
      });

      // Mark received messages as read
      await fetch('/api/messages/mark-read', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_id: thread.rawId,
          sender_type: thread.type,
          receiver_id: me.id,
          receiver_type: myType,
        }),
      });
      // Clear unread badge for this thread
      setUnreadMap((prev) => { const n = { ...prev }; delete n[thread.rawId]; return n; });
      fetchLastMessages();
    } catch (err) {
      console.error('loadConversation error:', err);
    } finally {
      setMsgLoading(false);
    }
  }, [me]);

  useEffect(() => {
    if (active) loadConversation(active);
    else setMessages([]);
  }, [activeId, active, loadConversation]);

  // Keep the open conversation in sync even when realtime delivery is unavailable.
  useEffect(() => {
    if (!me || !active) return undefined;

    let cancelled = false;
    const refreshActiveConversation = async () => {
      const params = new URLSearchParams({
        sender_id: me.id,
        sender_type: myType,
        receiver_id: active.rawId,
        receiver_type: active.type,
      });

      try {
        const response = await fetch(`/api/messages/conversation?${params}`);
        if (!response.ok) throw new Error(`Conversation refresh failed: ${response.status}`);
        const latestMessages = await response.json();
        if (!cancelled && Array.isArray(latestMessages)) {
          setMessages(latestMessages);
          const currentThread = activeRef.current;
          if (currentThread) {
            fetch('/api/messages/mark-read', {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sender_id: currentThread.rawId,
                sender_type: currentThread.type,
                receiver_id: me.id,
                receiver_type: myType,
              }),
            }).catch((error) => console.error('Active conversation read update error:', error));
          }
          fetchUnread();
          fetchLastMessages();
        }
      } catch (error) {
        if (!cancelled) console.error('Active conversation refresh error:', error);
      }
    };

    const intervalId = setInterval(refreshActiveConversation, 2000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [active, me, myType]);

  // Position a newly opened conversation before the browser paints it.
  useLayoutEffect(() => {
    if (!pendingInitialScrollRef.current || msgLoading || !messagesListRef.current) return;
    messagesListRef.current.scrollTop = messagesListRef.current.scrollHeight;
    pendingInitialScrollRef.current = false;
    initialPositionedRef.current = true;
  }, [messages, msgLoading]);

  // Keep following new messages after the initial position is set.
  useEffect(() => {
    if (initialPositionedRef.current) {
      initialPositionedRef.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    if ((!draft.trim() && !attachedFile) || !active || !me || sending) return;
    setSending(true);
    try {
      const formData = new FormData();
      formData.append('sender_id', me.id);
      formData.append('sender_type', myType);
      formData.append('receiver_id', active.rawId);
      formData.append('receiver_type', active.type);
      if (draft.trim()) formData.append('text', draft.trim());
      if (attachedFile) formData.append('attachment', attachedFile);

      const res = await fetch('/api/messages', { method: 'POST', body: formData });
      if (!res.ok) throw new Error(await res.text());
      const saved = await res.json();
      setMessages((prev) => [...prev, saved]);
      // Update last message map immediately
      setLastMsgMap((prev) => ({
        ...prev,
        [active.rawId]: { text: saved.text || (saved.attachment_type !== 'none' ? `📎 ${saved.attachment_name || 'Attachment'}` : ''), created_at: saved.created_at },
      }));
      setDraft('');
      clearAttachment();
      setShowEmoji(false);
    } catch (err) {
      console.error('Send error:', err);
    } finally {
      setSending(false);
    }
  }

  function onEmojiClick(emojiData) {
    setDraft((prev) => prev + emojiData.emoji);
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file);
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        setFilePreviewUrl(URL.createObjectURL(file));
      } else {
        setFilePreviewUrl(null);
      }
    }
    e.target.value = '';
  }

  function clearAttachment() {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setAttachedFile(null);
    setFilePreviewUrl(null);
  }

  useEffect(() => {
    function handleClickOutside(e) {
      if (emojiRef.current && !emojiRef.current.contains(e.target)) setShowEmoji(false);
    }
    if (showEmoji) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showEmoji]);

  const filteredThreads = threads
    .filter((t) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        t.name.toLowerCase().includes(q) ||
        (t.email && t.email.toLowerCase().includes(q));
      if (!matchesSearch) return false;
      if (filter === 'agents') return t.isAgent;
      if (filter === 'admins') return t.isAdmin;
      return true;
    })
    .sort((a, b) => {
      const ta = lastMsgMap[a.rawId]?.created_at ? new Date(lastMsgMap[a.rawId].created_at).getTime() : 0;
      const tb = lastMsgMap[b.rawId]?.created_at ? new Date(lastMsgMap[b.rawId].created_at).getTime() : 0;
      return tb - ta; // latest message first, no messages go to bottom
    });

  function formatTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function isMe(msg) {
    return String(msg.sender_id) === String(me?.id) &&
      msg.sender_type === myType;
  }

  return (
    <div className="card" style={{ height: '78vh' }}>
      <div className="d-flex h-100">
        {/* Left Sidebar */}
        <div className="border-end border-secondary border-opacity-25 d-flex flex-column" style={{ width: 340, flex: '0 0 340px' }}>
          <div className="p-4 border-bottom border-secondary border-opacity-25 pb-3">
            <div className="mb-3">
              <input
                type="text"
                className="form-control form-control-solid"
                placeholder="Search agents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="d-flex gap-1 bg-light rounded p-1">
              <button
                type="button"
                className={`btn btn-sm flex-grow-1 py-1 px-2 border-0 ${filter === 'all' ? 'bg-white shadow-sm fw-bold text-dark' : 'text-muted'}`}
                onClick={() => setFilter('all')}
                style={{ fontSize: '12px' }}
              >
                All ({threads.length})
              </button>
              <button
                type="button"
                className={`btn btn-sm flex-grow-1 py-1 px-2 border-0 ${filter === 'admins' ? 'bg-white shadow-sm fw-bold text-danger' : 'text-muted'}`}
                onClick={() => setFilter('admins')}
                style={{ fontSize: '12px' }}
              >
                Admins ({threads.filter((t) => t.isAdmin).length})
              </button>
              <button
                type="button"
                className={`btn btn-sm flex-grow-1 py-1 px-2 border-0 ${filter === 'agents' ? 'bg-white shadow-sm fw-bold text-primary' : 'text-muted'}`}
                onClick={() => setFilter('agents')}
                style={{ fontSize: '12px' }}
              >
                Agents ({threads.filter((t) => t.isAgent).length})
              </button>
            </div>
          </div>

          <div className="overflow-auto flex-grow-1">
            {loading ? (
              <div className="p-4 text-center text-muted fs-7">Loading…</div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-4 text-center text-muted fs-7">No agents found</div>
            ) : (
              filteredThreads.map((t) => (
                <div
                  key={t.id}
                  role="button"
                  onClick={() => {
                    setActiveId(t.id);
                    setUnreadMap((prev) => {
                      const next = { ...prev };
                      delete next[t.rawId];
                      return next;
                    });
                  }}
                  className={`d-flex align-items-center gap-3 p-3 px-4 border-bottom border-secondary border-opacity-25 ${activeId === t.id ? 'bg-light-primary' : ''}`}
                  style={{
                    cursor: 'pointer',
                    height: 74,
                    minHeight: 74,
                    maxHeight: 74,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  <Avatar name={t.name} src={t.photo} size={40} />
                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center justify-content-between gap-1 mb-1">
                      <div className="d-flex align-items-center min-w-0 me-1">
                        <span className={`fs-7 text-truncate fw-semibold ${activeId !== t.id && unreadMap[t.rawId] ? 'text-dark' : 'text-gray-800'}`}>{t.name}</span>
                        <span
                          className={`badge ms-2 flex-shrink-0 ${t.isAdmin ? 'badge-light-danger border border-danger' : 'badge-light-primary border border-primary'} border-opacity-25`}
                          style={{ fontSize: '10px', padding: '2px 6px', fontWeight: 600 }}
                        >
                          {t.role}
                        </span>
                      </div>
                      {lastMsgMap[t.rawId]?.created_at && (
                        <span className="fs-9 text-muted flex-shrink-0">{formatTime(lastMsgMap[t.rawId].created_at)}</span>
                      )}
                    </div>
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <div
                        className={`fs-8 text-truncate min-w-0 flex-grow-1 ${activeId !== t.id && unreadMap[t.rawId] ? 'fw-semibold text-dark' : 'text-muted'}`}
                        style={{ lineHeight: '18px' }}
                      >
                        {lastMsgMap[t.rawId]?.text || t.email || t.role}
                      </div>
                      {activeId !== t.id && unreadMap[t.rawId] > 0 && (
                        <span
                          className="badge badge-circle badge-danger flex-shrink-0"
                          style={{ minWidth: 20, height: 20, fontSize: '10px', padding: '0 4px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          {unreadMap[t.rawId]}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Chat Area */}
        {active ? (
          <div className="d-flex flex-column flex-grow-1">
            {/* Header */}
            <div className="d-flex align-items-center justify-content-between p-4 border-bottom border-secondary border-opacity-25">
              <div className="d-flex align-items-center gap-3">
                <Avatar name={active.name} src={active.photo} size={42} />
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-bold text-dark fs-6">{active.name}</span>
                    <span
                      className={`badge fw-bold ${active.isAdmin ? 'badge-light-danger border border-danger' : 'badge-light-primary border border-primary'} border-opacity-25`}
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                    >
                      {active.role}
                    </span>
                  </div>
                  <div className="fs-8 text-muted">{active.email || [active.duty, active.division].filter(Boolean).join(' · ') || 'Agent'}</div>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div ref={messagesListRef} className="flex-grow-1 overflow-auto p-4 d-flex flex-column gap-3">
              {msgLoading ? (
                <div className="d-flex align-items-center justify-content-center h-100 text-muted fs-7">Loading messages…</div>
              ) : messages.length === 0 ? (
                <div className="d-flex align-items-center justify-content-center h-100 text-muted fs-7">
                  No messages yet. Start a conversation with {active.name}.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = isMe(m);
                  return (
                    <div key={m.id} className={`d-flex ${mine ? 'justify-content-end' : 'justify-content-start'}`}>
                      <div
                        className={`p-3 rounded-3 ${mine ? 'bg-primary text-white' : 'bg-light-secondary text-dark'}`}
                        style={{ maxWidth: '65%' }}
                      >
                        {m.text && <div className="fs-7">{m.text}</div>}
                        {m.attachment_url && m.attachment_type === 'image' && (
                          <img
                            src={`/storage/${m.attachment_url}`}
                            alt={m.attachment_name}
                            style={{ maxWidth: 220, maxHeight: 180, borderRadius: 6, display: 'block', marginTop: m.text ? 8 : 0 }}
                          />
                        )}
                        {m.attachment_url && m.attachment_type === 'video' && (
                          <video
                            src={`/storage/${m.attachment_url}`}
                            controls
                            style={{ maxWidth: 220, maxHeight: 180, borderRadius: 6, display: 'block', marginTop: m.text ? 8 : 0 }}
                          />
                        )}
                        {m.attachment_url && m.attachment_type === 'document' && (
                          <a
                            href={`/storage/${m.attachment_url}`}
                            target="_blank"
                            rel="noreferrer"
                            className={`d-flex align-items-center gap-2 mt-1 ${mine ? 'text-white' : 'text-primary'}`}
                            style={{ fontSize: 13 }}
                          >
                            <i className="ki-duotone ki-file fs-4"><span className="path1"></span><span className="path2"></span></i>
                            {m.attachment_name || 'Download file'}
                          </a>
                        )}
                        <div className={`fs-9 mt-1 ${mine ? 'text-white opacity-75' : 'text-muted'}`}>{formatTime(m.created_at)}</div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Reply Bar */}
            <div className="border-top border-secondary border-opacity-25 p-4">
              {attachedFile && (
                <div className="mb-3 px-1">
                  <div className="position-relative d-inline-block rounded-3 overflow-hidden" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <button
                      type="button"
                      className="position-absolute btn btn-icon border-0 p-0"
                      style={{ top: 6, right: 6, zIndex: 2, width: 24, height: 24, borderRadius: '50%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      onClick={clearAttachment}
                    >
                      <i className="ki-duotone ki-cross fs-8 text-white"><span className="path1"></span><span className="path2"></span></i>
                    </button>
                    {filePreviewUrl && attachedFile.type.startsWith('image/') && (
                      <img src={filePreviewUrl} alt={attachedFile.name} style={{ maxHeight: 180, maxWidth: 280, objectFit: 'cover', display: 'block', borderRadius: 8 }} />
                    )}
                    {filePreviewUrl && attachedFile.type.startsWith('video/') && (
                      <video src={filePreviewUrl} controls style={{ maxHeight: 180, maxWidth: 280, display: 'block', borderRadius: 8 }} />
                    )}
                    {!filePreviewUrl && (
                      <div className="d-flex align-items-center gap-2 py-2 px-3">
                        <i className="ki-duotone ki-file fs-3 text-primary"><span className="path1"></span><span className="path2"></span></i>
                        <span className="fs-8 fw-semibold text-dark text-truncate" style={{ maxWidth: 200 }}>{attachedFile.name}</span>
                        <span className="fs-9 text-muted">({(attachedFile.size / 1024).toFixed(1)} KB)</span>
                      </div>
                    )}
                  </div>
                  {filePreviewUrl && (
                    <div className="fs-9 text-muted mt-1 text-truncate" style={{ maxWidth: 280 }}>{attachedFile.name}</div>
                  )}
                </div>
              )}

              <div className="d-flex align-items-center gap-2">
                <div className="position-relative" ref={emojiRef}>
                  <button
                    type="button"
                    className="btn btn-icon border-0 p-0"
                    style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: showEmoji ? '#e0eeff' : '#f5f5f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                    onClick={() => setShowEmoji((v) => !v)}
                  >
                    <i className="ki-duotone ki-emoji-happy fs-4" style={{ color: showEmoji ? '#0066fe' : '#6b7280' }}>
                      <span className="path1"></span><span className="path2"></span><span className="path3"></span>
                    </i>
                  </button>
                  {showEmoji && (
                    <div className="position-absolute shadow-lg rounded-3" style={{ bottom: '100%', left: 0, marginBottom: 8, zIndex: 100 }}>
                      <EmojiPicker onEmojiClick={onEmojiClick} width={320} height={400} searchPlaceholder="Search emoji..." skinTonesDisabled previewConfig={{ showPreview: false }} />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-icon border-0 p-0"
                  style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: '#f5f5f5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="ki-duotone ki-paper-clip fs-4" style={{ color: '#6b7280' }}><span className="path1"></span><span className="path2"></span></i>
                </button>
                <input ref={fileInputRef} type="file" accept="image/*,video/*,.pdf,.doc,.docx" className="d-none" onChange={handleFileSelect} />

                <input
                  type="text"
                  className="form-control flex-grow-1"
                  placeholder="Message..."
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  disabled={sending}
                />

                <button type="button" className="btn btn-primary px-4" onClick={handleSend} disabled={sending}>
                  {sending
                    ? <span className="spinner-border spinner-border-sm" />
                    : <i className="ki-duotone ki-send fs-4"><span className="path1"></span><span className="path2"></span></i>
                  }
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center" style={{ background: 'linear-gradient(135deg, #f8faff 0%, #eef4ff 100%)' }}>
            <div className="text-center" style={{ maxWidth: 360 }}>
              <div className="d-flex align-items-center justify-content-center mx-auto mb-4" style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)' }}>
                <i className="ki-duotone ki-message-text-2 fs-2x text-primary"><span className="path1"></span><span className="path2"></span><span className="path3"></span></i>
              </div>
              <h4 className="fw-bold text-dark mb-2">Messages</h4>
              <p className="text-muted fs-7 mb-0">
                {loading ? 'Loading agents…' : 'Select an agent from the list to start a conversation.'}
              </p>
            </div>
          </div>
        )}
>>>>>>> staging
      </div>
    </div>
  );
}
