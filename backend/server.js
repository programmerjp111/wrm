require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const path = require('path');

const corsOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL, 'http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173']
  : true;

const app = express();
app.use(cors({ origin: corsOrigins, credentials: true }));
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

const PORT = process.env.PORT || 5000;

// Bind to 0.0.0.0 immediately so Render port detection and health checks succeed
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

sequelize.authenticate()
  .then(() => {
    console.log('DB connected');
    const server = app.listen(PORT, HOST, () => console.log(`Server running on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`Port ${PORT} is already in use. Freeing port ${PORT} and restarting...`);
        const { exec } = require('child_process');
        exec(`fuser -k ${PORT}/tcp || kill -9 $(lsof -t -i:${PORT})`, (execErr) => {
          setTimeout(() => {
            server.listen(PORT, HOST, () => console.log(`Server running on http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
          }, 500);
        });
      } else {
        console.error('Server error:', err);
      }
    });
  })
  .catch((err) => {
    console.error('DB connection failed:', err.message || err);
  });
