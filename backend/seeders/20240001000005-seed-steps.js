'use strict';

// Full step seeder mirrored from Agency Admin Panel.dc.html
// Note: tbl_steps.actor is ENUM('talent', 'agent'), so demo 'System' actors map to 'agent'.

function makeStep(
  stageId,
  optionId,
  { group_name = null, type, actor, title, content = '', outcomes = [], conditions = [], settings = {} },
  sortOrder,
  now
) {
  return {
    stage_id: stageId,
    option_id: optionId || null,
    group_name,
    type,
    actor: actor === 'System' ? 'agent' : String(actor || 'talent').toLowerCase(),
    title,
    content,
    outcomes: JSON.stringify(outcomes),
    conditions: JSON.stringify(conditions),
    settings: JSON.stringify(settings),
    sort_order: sortOrder,
    created_at: now,
    updated_at: now,
  };
}

const OUTCOMES = {
  view: [
    { id: 'out-view-1', title: 'Talent opens it', checked: true, actions: ['Record a date', 'Open the next step'] },
  ],
  sign: [
    { id: 'out-sign-1', title: 'Sent to the talent', checked: true, actions: ['Open Dropbox Sign in a browser window', 'Return the talent to this stage afterwards'] },
    { id: 'out-sign-2', title: 'Signed — Dropbox webhook', checked: true, actions: ['Store the signed PDF on the profile and in Signed documents', 'Notify the assigned agent'] },
    { id: 'out-sign-appr', title: 'Approve document', checked: true, actions: ['Record approval date', 'Complete the stage — the next stage opens automatically'] },
    { id: 'out-sign-rej', title: 'Reject document', checked: true, actions: ["Capture the agent's reason (required)", 'Send email with the reason', 'Reopen this step for the talent'] },
  ],
  access: [
    { id: 'out-acc-1', title: 'Talent views credentials', checked: true, actions: ['Open the next step'] },
  ],
  confirm: [
    { id: 'out-tc-1', title: 'Talent confirms', checked: true, actions: ['Notify the assigned agent to verify', 'Open the next step'] },
    { id: 'out-tc-2', title: 'Agent rejects the confirmation', checked: true, actions: ['Send email with the reason', 'Reopen the checkbox'] },
  ],
  calendly: [
    { id: 'out-cal-1', title: 'Talent books session', checked: true, actions: ['Record a date', 'Open the next step'] },
    { id: 'out-cal-2', title: 'Talent selects cannot attend', checked: true, actions: ['Notify the assigned agent', 'Add a task to My to-do'] },
  ],
  vimeo: [
    { id: 'out-vim-1', title: 'Talent watches video', checked: true, actions: ['Record a date', 'Open the next step'] },
    { id: 'out-vim-2', title: 'Talent selects cannot attend', checked: true, actions: ['Notify the assigned agent'] },
  ],
  resource: [
    { id: 'out-res-1', title: 'Talent opens resources', checked: true, actions: ['Open the next step'] },
  ],
  upload: [
    { id: 'out-up-1', title: 'Talent submits files', checked: true, actions: ['Notify the assigned agent', 'Add a review task to My to-do'] },
    { id: 'out-up-2', title: 'Agent approves', checked: true, actions: ['Complete the step', 'Open the next step', 'Store files to the profile'] },
    { id: 'out-up-3', title: 'Agent declines', checked: true, actions: ['Send the reshoot email', 'Reopen this upload', 'Send push notification'] },
  ],
  quiz: [
    { id: 'out-qz-1', title: 'Talent submits quiz', checked: true, actions: ['Notify the assigned agent', 'Add a review task to My to-do'] },
    { id: 'out-qz-2', title: 'Agent approves quiz', checked: true, actions: ['Complete the step', 'Open the next step'] },
    { id: 'out-qz-3', title: 'Agent rejects quiz', checked: true, actions: ['Send email with quiz score/feedback', 'Reopen the quiz'] },
  ],
  assign: [
    { id: 'out-aa-1', title: 'Agent assigned', checked: true, actions: ['Notify the assigned agent', 'Open the next step'] },
  ],
  attendance: [
    { id: 'out-att-1', title: 'Talent attended', checked: true, actions: ['Record attendance date', 'Open the next step', 'Complete the stage'] },
    { id: 'out-att-2', title: 'Talent did not attend', checked: true, actions: ['Notify the assigned agent', 'Send reminder email', 'Hold the talent in this stage'] },
  ],
  approval: [
    { id: 'out-ap-1', title: 'Approve', checked: true, actions: ['Record approval date', 'Send push notification to the talent', 'Complete the stage — the next stage opens automatically'] },
    { id: 'out-ap-2', title: 'Reject', checked: true, actions: ["Capture the agent's reason (required)", 'Send email with the reason', 'Return the talent to previous step'] },
  ],
};

// Option-specific steps keyed by "<phasePrefix>|<stageName>|<optionName>"
const OPT_STEPS = {
  'p1|NDA|Adult': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Before we go further, please review and sign your NDA. Once signed, your contract will open in the app.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign NDA Document & Submit',
      content: 'Standard NDA Document (Dropbox) — Talent signs and submits the document. No agent approval required; agent can view the submitted document.',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: false, showDocToTalentOnceSigned: true, templateName: 'Standard NDA Document (Dropbox)' },
    },
  ],
  'p1|NDA|Minor': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Before we go further, please review and sign your NDA (talent + guardian co-signature). Once signed, your contract will open in the app.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign NDA Document & Submit (talent + guardian)',
      content: 'Minor NDA Document — Guardian Co-Sign (Dropbox). Requires both talent and guardian signatures; automatically prompts agent for approval.',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: true, showDocToTalentOnceSigned: true, templateName: 'Minor NDA Document (Dropbox)' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Approve Signed NDA',
      content: 'Review the talent + guardian signed NDA, then approve or reject. Opens Contract and files the PDF under Signed documents.',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Contract|Contract 18+': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Welcome to the agency. Please review and sign your representation contract. Your onboarding opens as soon as it is approved.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign Contract & Submit',
      content: 'Representation Contract 18+ (Dropbox)',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: true, showDocToTalentOnceSigned: true, templateName: 'Representation Contract 18+' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Approve Signed Contract',
      content: 'Opens Booking platform setup and sends the welcome email',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Contract|Kids & Teens': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Welcome to the agency. Please review and sign your Kids &amp; Teens representation contract with a guardian co-signature.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign Contract & Submit (guardian)',
      content: 'Kids & Teens Representation Contract (Dropbox)',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: true, showDocToTalentOnceSigned: true, templateName: 'Kids & Teens Contract' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Approve Signed Contract',
      content: 'Opens Booking platform setup and sends the welcome email',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Contract|Minor': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Welcome to the agency. Please review and sign your Minor representation contract with a guardian co-signature.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign Contract & Submit (guardian)',
      content: 'Minor Representation Contract (Dropbox)',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: true, showDocToTalentOnceSigned: true, templateName: 'Minor Representation Contract' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Approve Signed Contract',
      content: 'Opens Booking platform setup and sends the welcome email',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Contract|Non-MA': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Welcome to the agency. Please review and sign your Non-MA representation contract.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'sign_document', actor: 'talent', title: 'Sign Contract & Submit',
      content: 'Non-MA Representation Contract (Dropbox)',
      outcomes: OUTCOMES.sign,
      settings: { notifyAgentOnSign: true, needsAgentApproval: true, showDocToTalentOnceSigned: true, templateName: 'Non-MA Representation Contract' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Approve Signed Contract',
      content: 'Opens Booking platform setup and sends the welcome email',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Welcome Seminar|Welcome Seminar': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Next step: Welcome Seminar. This session covers how the agency operates, how models are submitted and booked, and what is expected of you as you begin working. Attendance is required by all new faces signed.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'calendly', actor: 'talent', title: 'Book Your Seminar',
      content: 'https://calendly.com/newfaces_wstudio/welcome-seminar',
      outcomes: OUTCOMES.calendly,
      settings: { addLinkNow: true, allowCannotAttend: true, stepDescription: 'In-person seminar registration via Calendly' },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attend / Not attend, each with its own actions',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Welcome Seminar|K&T': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Kids &amp; Teens Welcome Seminar. This session covers how the agency operates for kids and teens, how talent are submitted and booked, and parent/guardian expectations.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'calendly', actor: 'talent', title: 'Book Your Seminar',
      content: 'https://calendly.com/newfaces_wstudio/k_t_comm_lifestyle',
      outcomes: OUTCOMES.calendly,
      settings: { addLinkNow: true, allowCannotAttend: true, stepDescription: 'Kids & Teens seminar registration via Calendly' },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attend / Not attend, each with its own actions',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Welcome Seminar|Commercial/Lifestyle': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Commercial &amp; Lifestyle Welcome Seminar. This session covers commercial submissions, bookings, and agency expectations.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'calendly', actor: 'talent', title: 'Book Your Seminar',
      content: 'https://calendly.com/newfaces_wstudio/k_t_comm_lifestyle',
      outcomes: OUTCOMES.calendly,
      settings: { addLinkNow: true, allowCannotAttend: true, stepDescription: 'Commercial & Lifestyle seminar registration via Calendly' },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attend / Not attend, each with its own actions',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Welcome Seminar|OOT': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Out-of-Town Welcome Seminar. Watch the remote seminar recording in full before moving to New Face Orientation.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'vimeo', actor: 'talent', title: 'Book Your Seminar',
      content: 'https://vimeo.com/welcome-seminar-oot',
      outcomes: OUTCOMES.vimeo,
      settings: { addLinkNow: true, allowCannotAttend: true, stepDescription: 'Out-of-town remote seminar recording' },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attend / Not attend, each with its own actions',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Development|NF, M2, D2 — in person': [
    // Group 1: Development Workshop with Holly Hyatt
    { group_name: 'Development Workshop with Holly Hyatt', type: 'calendly', actor: 'talent', title: 'Book the Workshop', content: 'https://calendly.com/wilhelmina/developmentworkshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'assign_agent', actor: 'agent', title: 'Assign Workshop Agent', content: 'Holly Hyatt · supplies the session details', outcomes: OUTCOMES.assign, settings: { assignAgentNow: false, askDetails: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'provide_access', actor: 'talent', title: 'Provide Session Details', content: 'Date, time, location and contact', outcomes: OUTCOMES.access, settings: { assignValuesNow: false, accessFields: [{ id: 'f1', name: 'Date & Time', type: 'text', value: '' }, { id: 'f2', name: 'Location', type: 'text', value: '' }, { id: 'f3', name: 'Contact', type: 'text', value: 'Holly Hyatt' }] } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Attend / Not attend, each with its own actions', outcomes: OUTCOMES.attendance },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Movement video · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
    // Group 2: Self-Tape Workshop with Benjy Dobrin
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'calendly', actor: 'talent', title: 'Book the Workshop', content: 'https://calendly.com/wilhelmina/self-tape-workshop', outcomes: OUTCOMES.calendly, conditions: [{ id: 'cond-age-15', property: 'Age', operator: 'is greater than', value: '15' }], settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'assign_agent', actor: 'agent', title: 'Assign Workshop Agent', content: 'Benjy Dobrin · supplies the session details', outcomes: OUTCOMES.assign, settings: { assignAgentNow: false, askDetails: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'provide_access', actor: 'talent', title: 'Provide Session Details', content: 'Date, time, location and contact', outcomes: OUTCOMES.access, settings: { assignValuesNow: false, accessFields: [{ id: 'f1', name: 'Date & Time', type: 'text', value: '' }, { id: 'f2', name: 'Location', type: 'text', value: '' }, { id: 'f3', name: 'Contact', type: 'text', value: 'Benjy Dobrin' }] } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Attend / Not attend, each with its own actions', outcomes: OUTCOMES.attendance },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Self-tape practice · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
  ],
  'p1|Development|Other divisions & teens 13+': [
    { group_name: 'Development Workshop with Holly Hyatt', type: 'calendly', actor: 'talent', title: 'Book the Workshop', content: 'https://calendly.com/wilhelmina/developmentworkshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'assign_agent', actor: 'agent', title: 'Assign Workshop Agent', content: 'Holly Hyatt · supplies the session details', outcomes: OUTCOMES.assign, settings: { assignAgentNow: false, askDetails: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'provide_access', actor: 'talent', title: 'Provide Session Details', content: 'Date, time, location and contact', outcomes: OUTCOMES.access, settings: { assignValuesNow: false } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Attend / Not attend, each with its own actions', outcomes: OUTCOMES.attendance },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Video or images · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'calendly', actor: 'talent', title: 'Book the Workshop', content: 'https://calendly.com/wilhelmina/self-tape-workshop', outcomes: OUTCOMES.calendly, conditions: [{ id: 'cond-age-15', property: 'Age', operator: 'is greater than', value: '15' }], settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'assign_agent', actor: 'agent', title: 'Assign Workshop Agent', content: 'Benjy Dobrin · supplies the session details', outcomes: OUTCOMES.assign, settings: { assignAgentNow: false, askDetails: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'provide_access', actor: 'talent', title: 'Provide Session Details', content: 'Date, time, location and contact', outcomes: OUTCOMES.access, settings: { assignValuesNow: false } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Attend / Not attend, each with its own actions', outcomes: OUTCOMES.attendance },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Video or images · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
  ],
  'p1|Development|OOT — virtual': [
    { group_name: 'Development Workshop with Holly Hyatt', type: 'vimeo', actor: 'talent', title: 'Watch the Workshop', content: 'https://vimeo.com/development-workshop-holly', outcomes: OUTCOMES.vimeo, settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'complete_quiz', actor: 'talent', title: 'Workshop Quiz', content: 'Answers reviewed by the agent', outcomes: OUTCOMES.quiz, settings: { quizApprovalNeeded: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'view_resources', actor: 'talent', title: 'Workshop Materials', content: 'Development deck.pdf · Self-tape setup guide.pdf', outcomes: OUTCOMES.resource, settings: { uploadFilesNow: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Video or images · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Development Workshop with Holly Hyatt', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'vimeo', actor: 'talent', title: 'Watch the Workshop', content: 'https://vimeo.com/self-tape-workshop-benjy', outcomes: OUTCOMES.vimeo, conditions: [{ id: 'cond-age-15', property: 'Age', operator: 'is greater than', value: '15' }], settings: { addLinkNow: true, allowCannotAttend: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'complete_quiz', actor: 'talent', title: 'Workshop Quiz', content: 'Answers reviewed by the agent', outcomes: OUTCOMES.quiz, settings: { quizApprovalNeeded: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'view_resources', actor: 'talent', title: 'Workshop Materials', content: 'Self-tape setup guide.pdf', outcomes: OUTCOMES.resource, settings: { uploadFilesNow: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'upload_files', actor: 'talent', title: 'Upload Your Homework', content: 'Video or images · max 3', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Videos', 'Images'], requireAgentApproval: true } },
    { group_name: 'Self-Tape Workshop with Benjy Dobrin', type: 'agent_approval', actor: 'agent', title: 'Approve Workshop Completion', content: 'Approve or reject with a reason', outcomes: OUTCOMES.approval },
  ],
  'p3|Advanced Audition Workshop|In person': [
    {
      type: 'view_content', actor: 'talent', title: 'Workshop copy + focus list',
      content: '<p>On-camera ability, self-tape confidence and commercial audition skills matter across both modelling and talent opportunities. This workshop strengthens confidence, personality, emotional range and on-camera presence in commercial casting environments.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Register (Calendly)', content: 'https://calendly.com/wilhelmina/benjy-dobrin-advanced-audition-workshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks registered', content: 'Opens Continued testing', outcomes: OUTCOMES.attendance },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks attended', content: 'Required before Phase 4', outcomes: OUTCOMES.attendance },
  ],
  'p3|Advanced Audition Workshop|Virtual': [
    {
      type: 'view_content', actor: 'talent', title: 'Workshop copy + focus list',
      content: '<p>Virtual Advanced Audition Workshop. Strengthens on-camera confidence, personality, emotional range and commercial audition technique over Zoom.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Register (Calendly · Zoom)', content: 'https://calendly.com/wilhelmina/benjy-dobrin-advanced-audition-workshop-virtual', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks registered', content: 'Opens OOT continued testing', outcomes: OUTCOMES.attendance },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks attended', content: 'Required before Phase 4', outcomes: OUTCOMES.attendance },
  ],
  'p4|Mock casting & evaluation|In person': [
    {
      type: 'view_content', actor: 'talent', title: 'Evaluation copy + criteria',
      content: '<p>New Face Mock Casting &amp; Development Evaluation — the final step of development within the New Faces Division. Assessed on confidence, posing, expression range, communication, personal style, portfolio development, camera awareness and marketability.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Register (Calendly)', content: 'https://calendly.com/wilhelmina/new-face-casting-simulation-evaluation', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks attended', content: 'After the evaluation', outcomes: OUTCOMES.attendance },
    { type: 'agent_approval', actor: 'agent', title: 'Agent decision — approve or repeat', content: 'Repeat keeps this option open', outcomes: OUTCOMES.approval },
  ],
  'p4|Mock casting & evaluation|Virtual': [
    {
      type: 'view_content', actor: 'talent', title: 'Evaluation copy + criteria',
      content: '<p>Virtual New Face Mock Casting &amp; Development Evaluation — simulates a real client casting remotely to assess development, marketability and division alignment.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Register (Calendly · Zoom)', content: 'https://calendly.com/wilhelmina/mock-casting-development-evaluation-virtual', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Agent marks attended', content: 'After the evaluation', outcomes: OUTCOMES.attendance },
    { type: 'agent_approval', actor: 'agent', title: 'Agent decision — approve or repeat', content: 'Repeat keeps this option open', outcomes: OUTCOMES.approval },
  ],
};

// Stage-level steps keyed by "<phasePrefix>|<stageName>"
const STAGE_STEPS = {
  'p1|Booking platform setup': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Booking Platform Set-Up: Portfolio Pad — required for all.</p><p>The first step of onboarding is confirming your Portfolio Pad profile is accurate: measurements and sizing, stats and personal details, location and availability, skills and special attributes.</p><p>Our booking team uses Portfolio Pad to search and submit models, so an incomplete profile means you will not appear in the right searches.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Portfolio Pad Access',
      content: 'Use these login details to set up your Portfolio Pad account (portfoliopad.com/Talent_Login/)',
      outcomes: OUTCOMES.access,
      settings: {
        stepDescription: 'Use these details to log in to Portfolio Pad',
        assignValuesNow: true,
        accessFields: [
          { id: 'pp-1', name: 'Email hint', type: 'text', value: 'The email you used to submit' },
          { id: 'pp-2', name: 'Password', type: 'password', value: 'willyrm' },
          { id: 'pp-3', name: 'Agency ID', type: 'text', value: '10217' },
          { id: 'pp-4', name: 'Login URL', type: 'url', value: 'https://portfoliopad.com/Talent_Login/' },
        ],
      },
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Confirm Profile Setup',
      content: 'Confirm your profile is complete on Portfolio Pad',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Portfolio Pad account completed' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Agent approval',
      content: 'Verify Portfolio Pad profile and approve or reject with a reason',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|New Face Orientation': [
    {
      type: 'view_content', actor: 'talent', title: 'View Content',
      content: '<p>Next: New Face Orientation. Watch the orientation in full — it covers submissions, castings, expectations and how development is structured.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'vimeo', actor: 'talent', title: 'Watch the Orientation',
      content: 'https://vimeo.com/new-face-orientation',
      outcomes: OUTCOMES.vimeo,
      settings: { addLinkNow: true, allowCannotAttend: true, stepDescription: 'Vimeo link · talent may flag "cannot attend"' },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attend / Not attend, each with its own actions',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Testing': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Portfolio Testing. Review the photographers and packages below and select the one you would like to shoot with. Your agent will confirm the booking and payment, then finalise the details here.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'view_resources', actor: 'talent', title: 'Photographer list with packages',
      content: 'Agent curates who appears (Jen Lobo $450, Marco Trevisan $400, Priya Raman $375)',
      outcomes: OUTCOMES.resource,
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Select a photographer',
      content: 'No dates — notifies and emails the assigned agent',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Select photographer' },
    },
    {
      type: 'assign_agent', actor: 'agent', title: 'Agent books via Calendly and invoices in QuickBooks',
      content: 'Outside the app',
      outcomes: OUTCOMES.assign,
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Agent confirms shoot details',
      content: 'Opens Testing preparation after payment',
      outcomes: OUTCOMES.approval,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Confirmed shoot details',
      content: 'Date, time, location, photographer',
      outcomes: OUTCOMES.access,
      settings: { assignValuesNow: false },
    },
  ],
  'p1|Testing preparation': [
    { group_name: 'Step 1 — Review before practising', type: 'view_resources', actor: 'talent', title: 'Payment receipt', content: 'QuickBooks PDF uploaded by the agent', outcomes: OUTCOMES.resource },
    { group_name: 'Step 1 — Review before practising', type: 'view_resources', actor: 'talent', title: 'Call sheet', content: 'Generated in app', outcomes: OUTCOMES.resource },
    { group_name: 'Step 1 — Review before practising', type: 'view_resources', actor: 'talent', title: 'Mood boards and development deck', content: 'Agent upload & Development deck.pdf', outcomes: OUTCOMES.resource },
    { group_name: 'Step 2 — Preparation upload', type: 'upload_files', actor: 'talent', title: 'Upload: no make-up selfie', content: 'Max 3 · for skin and hair reference', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Images'], requireAgentApproval: true } },
    { group_name: 'Step 3 — Homework, one week before the shoot', type: 'upload_files', actor: 'talent', title: 'Upload: 3–5 looks pulled to wear', content: 'Max 10 images', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Images'], requireAgentApproval: true } },
    { group_name: 'Step 3 — Homework, one week before the shoot', type: 'upload_files', actor: 'talent', title: 'Upload: planned hair and make-up', content: 'Max 3 images', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Images'], requireAgentApproval: true } },
    { group_name: 'Step 3 — Homework, one week before the shoot', type: 'upload_files', actor: 'talent', title: 'Upload: nails and nail colour', content: 'Max 1 image', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Images'], requireAgentApproval: true } },
    { group_name: 'Agent-internal, hidden from talent', type: 'view_resources', actor: 'agent', title: 'Download all uploads as ZIP + call sheet', content: 'Single ZIP export for agent and photographer', outcomes: OUTCOMES.resource },
    { group_name: 'Agent-internal, hidden from talent', type: 'mark_attendance', actor: 'agent', title: 'Mark photographer introduction completed', content: 'After the intro email', outcomes: OUTCOMES.attendance },
    { group_name: 'Agent-internal, hidden from talent', type: 'mark_attendance', actor: 'agent', title: 'Mark photoshoot complete', content: 'Opens Images pending + at-home digitals email', outcomes: OUTCOMES.attendance },
    { group_name: 'Agent-internal, hidden from talent', type: 'agent_approval', actor: 'agent', title: 'Mark images received (date)', content: 'Closes the testing record', outcomes: OUTCOMES.approval },
  ],
  'p1|Images pending': [
    {
      type: 'view_content', actor: 'talent', title: 'Status message',
      content: '<p>Your shoot is complete. Images are being selected and retouched — we will let you know as soon as they are added to your portfolio.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Images received',
      content: 'Closes the testing record and opens Casting platforms',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|At-home digitals & videos': [
    {
      type: 'view_content', actor: 'talent', title: 'Instructions copy',
      content: '<p>Now that your first test shoot is complete, the next step is practising your at-home digitals. This is a required skill — agents will request updated digitals at any time, generally within 24 hours.</p><p>Review the deck, then submit 20–25 selects within 72 hours. File title format: AT HOME DIGITALS AND VIDEOS: First Name, Last Name</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'view_resources', actor: 'talent', title: 'Digitals deck',
      content: 'Digitals deck.pdf — must be reviewed before submitting',
      outcomes: OUTCOMES.resource,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'File naming + WeTransfer link',
      content: '20–25 selects within 72 hours via wilhelminarockymountains.wetransfer.com',
      outcomes: OUTCOMES.access,
      settings: {
        assignValuesNow: true,
        accessFields: [
          { id: 'wt-1', name: 'Submission Link', type: 'url', value: 'https://wilhelminarockymountains.wetransfer.com' },
          { id: 'wt-2', name: 'File Title Format', type: 'text', value: 'AT HOME DIGITALS AND VIDEOS: First Name, Last Name' },
        ],
      },
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Confirm submission',
      content: 'Files transfer outside the app',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'I have submitted via WeTransfer' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Agent review — approve, decline or complete',
      content: 'Decline reopens the submission step; Approve & Complete opens Booking orientation',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Booking orientation': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Next: Booking Orientation. This session introduces the booking team and how jobs, options and confirmations work.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'calendly', actor: 'talent', title: 'Orientation sign-up',
      content: 'https://calendly.com/wilhelmina/booking-orientation',
      outcomes: OUTCOMES.calendly,
      settings: { addLinkNow: true },
    },
    {
      type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance',
      content: 'Attended opens Casting platforms; Not attended returns talent to registration',
      outcomes: OUTCOMES.attendance,
    },
  ],
  'p1|Casting platforms': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Now that we have your images on file, the next step is setting up your casting platforms. Your profiles must be complete and accurate before we can move you forward.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Casting Networks card',
      content: 'Edit the Wilhelmina profile, one headshot, no paid plan needed (invite email from platform)',
      outcomes: OUTCOMES.access,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Casting.com card',
      content: 'Add agency under Representation, notifications on (v2.talent.casting.com)',
      outcomes: OUTCOMES.access,
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Actors Access card (optional)',
      content: 'Theatrical only — request sends a note to the agent',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Request Actors Access link' },
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Mark both required profiles complete',
      content: 'After both required cards are opened',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Both required profiles complete' },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Agent reviews and approves',
      content: 'Opens Portfolio book & comp cards',
      outcomes: OUTCOMES.approval,
    },
  ],
  'p1|Portfolio book & comp cards': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy with pricing',
      content: '<p>Now that your portfolio is live and your casting profiles are complete, we can move forward with your portfolio book and comp cards. These are essential marketing tools for in-person castings and client go-sees.</p><p>Portfolio book and composite cards, redesigns and reprinting included — $300. Shipping fee: $25.</p>',
      outcomes: OUTCOMES.view,
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Order checkbox',
      content: 'Check "Order" ($300)',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Order portfolio book & comp cards' },
    },
    {
      type: 'talent_confirmation', actor: 'talent', title: 'Ship checkbox',
      content: 'Adds $25 to the invoice',
      outcomes: OUTCOMES.confirm,
      settings: { confirmationButtonText: 'Ship to my address (+$25)' },
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Shipping address form',
      content: 'Only when Ship is checked',
      outcomes: OUTCOMES.access,
      settings: { assignValuesNow: false },
    },
    {
      type: 'agent_approval', actor: 'agent', title: 'Agent marks paid — pick up or ship',
      content: 'After the QuickBooks invoice is paid · receipt upload',
      outcomes: OUTCOMES.approval,
    },
    {
      type: 'provide_access', actor: 'talent', title: 'Receipt + pick-up date or tracking number',
      content: 'Tracking number is pulled into the shipping email automatically',
      outcomes: OUTCOMES.access,
      settings: { assignValuesNow: false },
    },
  ],
  'p2|Pending Phase 2': [
    { type: 'view_content', actor: 'talent', title: 'Status message', content: '<p>Holding list — Phase 1 complete. Waiting for agent to trigger Move to Phase 2 (expected around day 90).</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Move to Phase 2', content: 'Agent triggers Move to Phase 2 manually — never automatic', outcomes: OUTCOMES.approval },
  ],
  'p2|Continued Development Workshop': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>As part of Phase 2 within the New Faces Division, talent attend a Continued Development Workshop led by Holly Hyatt in a small group setting. Evaluated on personal style, model bag preparation, movement and posing, expression range, confidence and casting presence.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Workshop registration', content: 'https://calendly.com/wilhelmina/continued-development-workshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Attended opens Evaluation outcome for the agent', outcomes: OUTCOMES.attendance },
  ],
  'p2|Evaluation outcome': [
    { type: 'view_content', actor: 'agent', title: 'Evaluation decision point', content: '<p>Agent picks one of four paths: Ready for runway, Ready for agency digitals, Ready for at-home digitals, or Needs to repeat the workshop.</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Select evaluation outcome', content: 'Only the chosen path opens for the talent', outcomes: OUTCOMES.approval },
  ],
  'p2|Runway Workshop': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Models who complete the Continued Development Workshop and meet the height and runway criteria are invited to register for the Runway Workshop.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Workshop registration', content: 'https://calendly.com/wilhelmina/runway-workshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Returns talent to the digitals path', outcomes: OUTCOMES.attendance },
  ],
  'p2|Agency / photographer digitals': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Based on your Continued Development Workshop evaluation, you are ready to shoot more client-focused digitals and videos.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Option A — complimentary agency digitals', content: 'https://calendly.com/wilhelmina/agency-digitalsandvideos', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'calendly', actor: 'talent', title: 'Option B — elevated digitals with Jen Lobo, $75', content: 'https://calendly.com/wilhelmina/digitals-with-jen-lobo', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'assign_agent', actor: 'agent', title: 'Selection notifies the agent', content: 'No dates chosen in app', outcomes: OUTCOMES.assign },
    { type: 'agent_approval', actor: 'agent', title: 'Agent records the shoot and approves', content: 'Completes the stage', outcomes: OUTCOMES.approval },
  ],
  'p2|Photographer / at-home digitals': [
    {
      type: 'view_content', actor: 'talent', title: 'Instructions',
      content: '<p>Updated digitals and videos. Choose elevated digitals with Jen Lobo ($75) or at-home digitals using the agency resources and tutorials (max 50 digitals, 4 videos).</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'upload_files', actor: 'talent', title: 'Upload Digitals & Videos', content: 'Max 50 images, 4 videos', outcomes: OUTCOMES.upload, settings: { allowedFileTypes: ['Images', 'Videos'], requireAgentApproval: true } },
    { type: 'talent_confirmation', actor: 'talent', title: 'Submit for review', content: 'After uploads or WeTransfer submission', outcomes: OUTCOMES.confirm, settings: { confirmationButtonText: 'Submit for review' } },
    { type: 'agent_approval', actor: 'agent', title: 'Reviewed by New Faces division', content: 'Approve or mark Reshoot required', outcomes: OUTCOMES.approval },
  ],
  'p2|Advanced Audition Workshop': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>The Advanced Audition Workshop is the next step for talent focused on commercial auditions, self-tapes and on-camera bookings, led by Benjy Dobrin.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'calendly', actor: 'talent', title: 'Workshop registration', content: 'https://calendly.com/wilhelmina/benjy-dobrin-advanced-audition-workshop', outcomes: OUTCOMES.calendly, settings: { addLinkNow: true } },
    { type: 'mark_attendance', actor: 'agent', title: 'Mark Attendance', content: 'Completes Phase 2 for talent-type profiles', outcomes: OUTCOMES.attendance },
  ],
  'p3|Pending Phase 3': [
    { type: 'view_content', actor: 'talent', title: 'Status message', content: '<p>Holding list for everyone who completed Phase 2. Phase 3 normally starts around day 180. Talent-only profiles skip Phase 3 and route to Phase 4.</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Move to Phase 3', content: 'Agent triggers Move to Phase 3', outcomes: OUTCOMES.approval },
  ],
  'p3|Continued testing': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Continued Testing. A single test shoot is only the beginning of the portfolio-building process — two to three strong tests show range, versatility, confidence, movement and how you translate across visual categories.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'view_resources', actor: 'talent', title: 'Photographer list for this stage', content: 'Agent picks who appears per talent', outcomes: OUTCOMES.resource },
    { type: 'talent_confirmation', actor: 'talent', title: 'Select a photographer', content: 'Notifies and emails the assigned agent', outcomes: OUTCOMES.confirm, settings: { confirmationButtonText: 'Select photographer' } },
    { type: 'assign_agent', actor: 'agent', title: 'Agent books and confirms shoot details', content: 'After the selection', outcomes: OUTCOMES.assign },
    { type: 'mark_attendance', actor: 'agent', title: 'Mark shoot completed → edits received → added to portfolio', content: 'Three dates, recorded in sequence', outcomes: OUTCOMES.attendance },
    { type: 'agent_approval', actor: 'agent', title: 'Unresponsive / unable to test', content: 'Holds the talent in Pending Phase 4', outcomes: OUTCOMES.approval },
  ],
  'p3|OOT continued testing': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Continued Testing. Please connect with your New Faces agents to discuss testing options and photographers suggested in your market.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'talent_confirmation', actor: 'talent', title: 'Message the assigned agent', content: 'Chat message also emails the agent', outcomes: OUTCOMES.confirm, settings: { confirmationButtonText: 'Message my agent' } },
    { type: 'agent_approval', actor: 'agent', title: 'Agent records photographer & portfolio add', content: 'Qualifies talent for Phase 4', outcomes: OUTCOMES.approval },
  ],
  'p3|Shoot tracking': [
    { type: 'view_content', actor: 'agent', title: 'Status message', content: '<p>Agent-side record for every test in Phase 3: Shoot completed, Edits selected / received, Added to portfolio, Unresponsive / unable to test.</p>', outcomes: OUTCOMES.view },
    { type: 'mark_attendance', actor: 'agent', title: 'Record shoot tracking dates', content: 'Drives pipeline & reports', outcomes: OUTCOMES.attendance },
  ],
  'p3|Pending Phase 4': [
    { type: 'view_content', actor: 'agent', title: 'Status message', content: '<p>Holding list between Phase 3 and Phase 4. Begins when Advanced Audition Workshop is attended AND Added to portfolio is set.</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Move to Phase 4', content: 'Triggers Move to Phase 4', outcomes: OUTCOMES.approval },
  ],
  'p4|Pending Phase 4': [
    { type: 'view_content', actor: 'agent', title: 'Status message', content: '<p>Final holding list. Mainboard, Direct, Classic, Commercial, Kids &amp; Teens and Talent profiles skip evaluation and go straight to Development complete.</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Move to Phase 4', content: 'Routes to Mock casting or Development complete', outcomes: OUTCOMES.approval },
  ],
  'p4|Evaluation outcome': [
    { type: 'view_content', actor: 'agent', title: 'Evaluation outcome notes', content: '<p>Approved finishes development; Repeat invites the talent back the following month with feedback.</p>', outcomes: OUTCOMES.view },
    { type: 'agent_approval', actor: 'agent', title: 'Approve or Repeat', content: 'Approved → Division placement + Development complete; Repeat → Mock casting stays open', outcomes: OUTCOMES.approval },
  ],
  'p4|Division placement': [
    { type: 'view_content', actor: 'agent', title: 'Board assignment', content: '<p>Agent-internal record of the board the talent moves onto (Mainboard, Direct, Classic, Commercial, Kids &amp; Teens, Talent, M2 / D2 / Lifestyle).</p>', outcomes: OUTCOMES.view },
    { type: 'assign_agent', actor: 'agent', title: 'Record division placement', content: 'Recorded on the talent profile', outcomes: OUTCOMES.assign },
  ],
  'p4|Development complete': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Congratulations — you have completed New Face development. Your Resource library is now open and will stay available for as long as you are with the agency.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'talent_confirmation', actor: 'talent', title: 'Mark as read', content: 'Opens Resource library and closes completed phase timelines', outcomes: OUTCOMES.confirm, settings: { confirmationButtonText: 'Open Resource Library' } },
  ],
  'p4|Resource library': [
    {
      type: 'view_content', actor: 'talent', title: 'Stage copy',
      content: '<p>Your Resource library. Everything from your development — decks, guides, tutorials and your signed documents — stays here for reference.</p>',
      outcomes: OUTCOMES.view,
    },
    { type: 'view_resources', actor: 'talent', title: 'Resource attachments', content: 'Development decks, Digitals & self-tape guides, Signed documents, Agency policies', outcomes: OUTCOMES.resource, settings: { uploadFilesNow: true } },
    { type: 'talent_confirmation', actor: 'talent', title: 'Mark as read', content: 'Remains open for the life of the account', outcomes: OUTCOMES.confirm, settings: { confirmationButtonText: 'Got it' } },
  ],
};

function phasePrefix(phaseName) {
  const m = /^Phase\s+(\d+)/i.exec(phaseName || '');
  return m ? `p${m[1]}` : 'p1';
}

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const { sequelize } = queryInterface;

    const [phases] = await sequelize.query('SELECT id, name FROM tbl_phases');
    const phaseMap = new Map(phases.map((p) => [p.id, phasePrefix(p.name)]));

    const [stages] = await sequelize.query('SELECT id, phase_id, parent_id, name FROM tbl_stages ORDER BY id ASC');
    if (!stages.length) return;

    const parentStageById = new Map(stages.filter((s) => s.parent_id === null).map((s) => [s.id, s]));
    const optionsByParentId = new Map();
    stages
      .filter((s) => s.parent_id !== null)
      .forEach((opt) => {
        if (!optionsByParentId.has(opt.parent_id)) optionsByParentId.set(opt.parent_id, []);
        optionsByParentId.get(opt.parent_id).push(opt);
      });

    const rows = [];

    for (const stage of stages.filter((s) => s.parent_id === null)) {
      const pPrefix = phaseMap.get(stage.phase_id) || 'p1';
      const opts = optionsByParentId.get(stage.id) || [];

      if (opts.length > 0) {
        for (const opt of opts) {
          const optKey = `${pPrefix}|${stage.name}|${opt.name}`;
          const list = OPT_STEPS[optKey];
          if (list && list.length) {
            list.forEach((item, idx) => {
              rows.push(makeStep(stage.id, opt.id, item, idx + 1, now));
            });
          }
        }
      } else {
        const stageKey = `${pPrefix}|${stage.name}`;
        const list = STAGE_STEPS[stageKey];
        if (list && list.length) {
          list.forEach((item, idx) => {
            rows.push(makeStep(stage.id, null, item, idx + 1, now));
          });
        }
      }
    }

    await queryInterface.bulkDelete('tbl_steps', null, {});
    if (rows.length) {
      await queryInterface.bulkInsert('tbl_steps', rows);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_steps', null, {});
  },
};
