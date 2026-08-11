export const emails = [
  { name: 'Welcome + app download', trigger: 'Talent account linked to a profile', status: 'Live' },
  { name: 'NDA ready to sign', trigger: 'NDA stage opens', status: 'Live' },
  { name: 'Contract approved', trigger: 'Agent approves contract', status: 'Live' },
  {
    name: 'Welcome Seminar — registration', trigger: 'Portfolio Pad approved', status: 'Edited',
    subject: 'Next step: your Welcome Seminar — [firstName]',
    body: 'Hi [firstName],\n\nThank you for completing your Portfolio Pad setup. The next step is registering for your Welcome Seminar — use the link on this stage to pick a time that works for you.\n\nSee you there,\n[agentName]',
  },
  { name: 'New Face Orientation', trigger: 'Seminar marked attended', status: 'Live' },
  { name: 'Development homework', trigger: 'Workshop marked attended', status: 'Live' },
  { name: 'Photoshoot confirmed / test prep', trigger: 'Agent confirms shoot details', status: 'Live' },
  { name: 'At-home digitals', trigger: 'Photoshoot marked complete', status: 'Live' },
  { name: 'Digital reshoot required', trigger: 'Agent declines digitals', status: 'New' },
  { name: 'Casting platforms setup', trigger: 'Digitals approved or images received', status: 'Live' },
  { name: 'Portfolio book — shipped', trigger: 'Agent marks paid + ship', status: 'Live' },
  { name: 'Phase 2 continued development', trigger: 'Agent moves talent to Phase 2', status: 'Live' },
  { name: 'Development evaluation follow-up', trigger: 'Agent marks repeat', status: 'Live' },
  { name: 'Congratulations — development completed', trigger: 'Evaluation approved', status: 'Live' },
];

export const mergeFields = ['[firstName]', '[agentName]', '[stageLink]', '[calendlyLink]'];
export const emailPhases = ['All phases', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4'];
