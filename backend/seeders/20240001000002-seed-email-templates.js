'use strict';

const templates = [
  { title: 'Welcome + app download', subject: 'Welcome to Wilhelmina, [firstName]!', body: 'Hi [firstName],\n\nWelcome! Download the app to get started.', status: 'active' },
  { title: 'NDA ready to sign', subject: 'Your NDA is ready to sign', body: 'Hi [firstName],\n\nYour NDA is ready. Please sign it to proceed.', status: 'active' },
  { title: 'Contract approved', subject: 'Your contract has been approved', body: 'Hi [firstName],\n\nGreat news — your contract has been approved by [agentName].', status: 'active' },
  { title: 'Welcome Seminar — registration', subject: 'Next step: your Welcome Seminar — [firstName]', body: 'Hi [firstName],\n\nThank you for completing your Portfolio Pad setup. The next step is registering for your Welcome Seminar — use the link on this stage to pick a time that works for you.\n\nSee you there,\n[agentName]', status: 'active' },
  { title: 'New Face Orientation', subject: 'Your New Face Orientation details', body: 'Hi [firstName],\n\nHere are the details for your New Face Orientation.', status: 'active' },
  { title: 'Development homework', subject: 'Your development homework', body: 'Hi [firstName],\n\nPlease complete the attached development homework before your next session.', status: 'active' },
  { title: 'Photoshoot confirmed / test prep', subject: 'Your photoshoot is confirmed', body: 'Hi [firstName],\n\nYour photoshoot has been confirmed. Here is how to prepare.', status: 'active' },
  { title: 'At-home digitals', subject: 'Submit your at-home digitals', body: 'Hi [firstName],\n\nPlease submit your at-home digitals using the link below.', status: 'active' },
  { title: 'Digital reshoot required', subject: 'Reshoot required — [firstName]', body: 'Hi [firstName],\n\nUnfortunately we need to schedule a reshoot. Please contact [agentName].', status: 'inactive' },
  { title: 'Casting platforms setup', subject: 'Set up your casting platforms', body: 'Hi [firstName],\n\nIt is time to set up your casting platforms. Follow the steps at [stageLink].', status: 'active' },
  { title: 'Portfolio book — shipped', subject: 'Your portfolio book has shipped!', body: 'Hi [firstName],\n\nYour portfolio book is on its way!', status: 'active' },
  { title: 'Phase 2 continued development', subject: 'Welcome to Phase 2, [firstName]!', body: 'Hi [firstName],\n\nCongratulations on moving to Phase 2. Here is what comes next.', status: 'active' },
  { title: 'Development evaluation follow-up', subject: 'Development evaluation follow-up', body: 'Hi [firstName],\n\nThank you for your continued development. Here is your follow-up.', status: 'active' },
  { title: 'Congratulations — development completed', subject: 'Congratulations, [firstName]!', body: 'Hi [firstName],\n\nCongratulations on completing your development program!', status: 'active' },
  { title: 'Welcome Agent Account', subject: 'Welcome to Wilhelmina Rocky Mountains - Your Agent Account Details', body: '<p>Dear <strong>[firstName]</strong>,</p><p>Welcome to <strong>Wilhelmina Rocky Mountains</strong>! We are thrilled to have you join our team as an Agent.</p><p>Your agent portal account has been successfully created. Below are your login credentials to access the administrative portal:</p><p style="background-color:#1e1e1e; padding:15px; border-left:4px solid #ffffff; margin:15px 0;"><strong>Portal Login Credentials:</strong><br/><strong>Email:</strong> [email]<br/><strong>Temporary Password:</strong> [password]</p><p>Please log in and update your password under settings after your initial sign in.</p><p>Best regards,<br/><strong>Wilhelmina Rocky Mountains Team</strong></p>', status: 'active' },
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('tbl_email_templates',
      templates.map((t) => ({ ...t, created_at: now, updated_at: now }))
    );
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_email_templates', null, {});
  },
};
