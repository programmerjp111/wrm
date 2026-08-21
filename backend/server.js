require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');

const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// serve uploaded files
app.use('/storage', express.static(path.join(__dirname, 'storage')));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/agency-details', require('./routes/agencyDetails'));
app.use('/api/agent-types', require('./routes/agentTypes'));
app.use('/api/agents', require('./routes/agents'));
app.use('/api/photographer-styles', require('./routes/photographerStyles'));
app.use('/api/photographers', require('./routes/photographers'));
app.use('/api/photographers/:photographerId/packages', require('./routes/photographerPackages'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/workflows', require('./routes/workflows'));
app.use('/api/workflows/:workflowId/phases', require('./routes/phases'));
app.use('/api/phases/:phaseId/stages', require('./routes/stages'));
app.use('/api/email-templates', require('./routes/emailTemplates'));

const PORT = process.env.PORT || 5000;

sequelize.authenticate()
  .then(() => {
    console.log('DB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.error('DB connection failed:', err));
