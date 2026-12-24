require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const path = require('path');
const { initSockets } = require('./sockets');

const app = express();
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());

// serve uploaded files
app.use('/storage', express.static(path.join(__dirname, 'storage')));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/agency-details', require('./routes/agencyDetails'));
app.use('/api/agent-types', require('./routes/agentTypes'));
app.use('/api/agents', require('./routes/agents'));
app.use('/api/photographer-styles', require('./routes/photographerStyles'));
app.use('/api/photographers', require('./routes/photographers'));
app.use('/api/photographers/:photographerId/packages', require('./routes/photographerPackages'));
app.use('/api/photographers/:photographerId/gallery', require('./routes/photographerGallery'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/workflows', require('./routes/workflows'));
app.use('/api/workflows/:workflowId/phases', require('./routes/phases'));
app.use('/api/phases/:phaseId/stages', require('./routes/stages'));
app.use('/api/email-templates', require('./routes/emailTemplates'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/dropbox-sign', require('./routes/dropboxSign'));
app.use('/api/announcements', require('./routes/announcements'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/admin-tasks', require('./routes/adminTasks'));
app.use('/api/talents', require('./routes/talents'));
app.use('/api/talents/:talentId/records', require('./routes/talentRecords'));
app.use('/api/talent-workflows', require('./routes/talentWorkflows'));
app.use('/api/workflow-approvals', require('./routes/workflowApprovals'));
app.use('/api/socket', require('./routes/socket'));
app.get('/socket-docs', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'socket-docs.html'));
});

const PORT = process.env.PORT || 5000;

// Bind to 0.0.0.0 immediately so Render port detection and health checks succeed
const server = http.createServer(app);
initSockets(server);

server.listen(PORT, '0.0.0.0', () => {
  const host = process.env.HOST && process.env.HOST !== '0.0.0.0' ? process.env.HOST : 'localhost';
  console.log(`Server running on port ${PORT}`);
  console.log(`Socket Docs: http://${host}:${PORT}/socket-docs (also /api/socket/docs)`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
});

sequelize.authenticate()
  .then(() => {
    console.log('DB connected');
  })
  .catch((err) => {
    console.error('DB connection failed:', err.message || err);
  });
