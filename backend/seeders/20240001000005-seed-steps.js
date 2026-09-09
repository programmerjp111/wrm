'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const { sequelize } = queryInterface;

    // Fetch existing stages and options
    const [stages] = await sequelize.query('SELECT id, parent_id, name FROM tbl_stages');
    if (!stages.length) return;

    const dummySteps = [];

    // Find NDA stage and its options
    const ndaParent = stages.find((s) => s.name === 'NDA' && s.parent_id === null);
    const adultOpt = stages.find((s) => s.name === 'Adult' && s.parent_id === ndaParent?.id);
    const minorOpt = stages.find((s) => s.name === 'Minor' && s.parent_id === ndaParent?.id);

    const targetStageId = ndaParent ? ndaParent.id : stages[0].id;
    const targetAdultOptionId = adultOpt ? adultOpt.id : null;
    const targetMinorOptionId = minorOpt ? minorOpt.id : null;

    // Helper to add NDA steps
    const addNdaStepsForOption = (stageId, optionId) => {
      dummySteps.push(
        {
          stage_id: stageId,
          option_id: optionId,
          group_name: 'Document Signing',
          type: 'view_content',
          actor: 'talent',
          title: 'View NDA Terms & Overview',
          content: '<p>Please read through our standard non-disclosure agreement before signing.</p>',
          outcomes: JSON.stringify([
            {
              id: 'out-1',
              title: 'Talent reads content',
              checked: true,
              actions: [
                {
                  name: 'Record a date',
                  goesTo: 'The agent assigned to this talent',
                  dueIn: '',
                  showsIn: 'My to-do – Approvals',
                  emailAgent: false,
                },
                {
                  name: 'Open the next step',
                  goesTo: 'The talent',
                  dueIn: '',
                  showsIn: 'App Dashboard',
                  emailAgent: false,
                },
              ],
            },
          ]),
          conditions: JSON.stringify([
            { id: 'cond-1', property: 'Age', operator: 'is greater than', value: '15' },
          ]),
          settings: JSON.stringify({}),
          sort_order: 1,
          created_at: now,
          updated_at: now,
        },
        {
          stage_id: stageId,
          option_id: optionId,
          group_name: 'Document Signing',
          type: 'sign_document',
          actor: 'talent',
          title: 'Sign NDA Document & Submit',
          content: 'Standard NDA Document (Dropbox)',
          outcomes: JSON.stringify([
            {
              id: 'out-sign-1',
              title: 'Signed — Dropbox webhook',
              checked: true,
              actions: [
                {
                  name: 'Store the signed PDF on the profile and in Signed documents',
                  goesTo: 'The system',
                  dueIn: '',
                  showsIn: 'Profile',
                  emailAgent: false,
                },
                {
                  name: 'Notify the assigned agent',
                  goesTo: 'The agent assigned to this talent',
                  dueIn: '1 day',
                  showsIn: 'My to-do – Approvals',
                  emailAgent: true,
                },
              ],
            },
          ]),
          conditions: JSON.stringify([]),
          settings: JSON.stringify({
            notifyAgentOnSign: true,
            needsAgentApproval: true,
            showDocToTalentOnceSigned: true,
            templateName: 'Standard NDA Document (Dropbox)',
          }),
          sort_order: 2,
          created_at: now,
          updated_at: now,
        },
        {
          stage_id: stageId,
          option_id: optionId,
          group_name: 'Agent Review',
          type: 'agent_approval',
          actor: 'agent',
          title: 'Approve Signed NDA',
          content: 'Review signed document submitted by talent',
          outcomes: JSON.stringify([
            {
              id: 'out-appr-1',
              title: 'Approve',
              checked: true,
              actions: [
                {
                  name: 'Record approval date',
                  goesTo: 'The system',
                  dueIn: '',
                  showsIn: 'Audit log',
                  emailAgent: false,
                },
                {
                  name: 'Complete the stage — the next stage opens automatically',
                  goesTo: 'The talent',
                  dueIn: '',
                  showsIn: 'App Dashboard',
                  emailAgent: false,
                },
              ],
            },
          ]),
          conditions: JSON.stringify([]),
          settings: JSON.stringify({ requireAgentApproval: true }),
          sort_order: 3,
          created_at: now,
          updated_at: now,
        }
      );
    };

    if (targetAdultOptionId) addNdaStepsForOption(targetStageId, targetAdultOptionId);
    if (targetMinorOptionId) addNdaStepsForOption(targetStageId, targetMinorOptionId);

    // Add steps for other stages
    stages.forEach((s) => {
      if (s.name === 'Booking Platform Setup') {
        const pId = s.parent_id || s.id;
        const optId = s.parent_id ? s.id : null;
        dummySteps.push(
          {
            stage_id: pId,
            option_id: optId,
            group_name: 'Credentials & Access',
            type: 'provide_access',
            actor: 'talent',
            title: 'Portfolio Pad Access',
            content: 'Use these login details to set up your Portfolio Pad account',
            outcomes: JSON.stringify([]),
            conditions: JSON.stringify([]),
            settings: JSON.stringify({ stepDescription: 'Use these details to log in' }),
            sort_order: 1,
            created_at: now,
            updated_at: now,
          },
          {
            stage_id: pId,
            option_id: optId,
            group_name: 'Confirmation',
            type: 'talent_confirmation',
            actor: 'talent',
            title: 'Confirm Profile Setup',
            content: 'Confirm your profile is complete on Portfolio Pad',
            outcomes: JSON.stringify([
              {
                id: 'out-conf-1',
                title: 'Talent checks the box',
                checked: true,
                actions: [
                  {
                    name: 'Notify the assigned agent to verify',
                    goesTo: 'The agent assigned to this talent',
                    dueIn: '2 days',
                    showsIn: 'My to-do – Approvals',
                    emailAgent: true,
                  },
                ],
              },
            ]),
            conditions: JSON.stringify([]),
            settings: JSON.stringify({ buttonText: 'I have completed this' }),
            sort_order: 2,
            created_at: now,
            updated_at: now,
          }
        );
      }
    });

    if (dummySteps.length) {
      await queryInterface.bulkDelete('tbl_steps', null, {});
      await queryInterface.bulkInsert('tbl_steps', dummySteps);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_steps', null, {});
  },
};
