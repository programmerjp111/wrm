'use strict';

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert('tbl_agency_details', [{
      business_name: 'Wilhelmina Rocky Mountains',
      contact_email: 'info@wilhelminarockymountains.com',
      instagram: 'https://instagram.com/wilhelminarm',
      facebook: 'https://facebook.com/wilhelminarm',
      address: '1512 Larimer St, Suite 400\nDenver, CO 80202',
      timezone: 'America/Denver',
      created_at: now,
      updated_at: now,
    }]);

    const divisions = [
      { name: 'New Faces', description: 'Newly signed models in development' },
      { name: 'M2', description: 'Main board — women' },
      { name: 'D2', description: 'Main board — men' },
      { name: 'Lifestyle', description: 'Commercial and lifestyle' },
      { name: 'Kids & Teens', description: 'Under 18' },
    ];

    const duties = [
      { name: 'Booker', description: 'Books jobs, manages client relationships and confirmations' },
      { name: 'Development agent', description: 'Runs workshops and moves talent through the workflow' },
      { name: 'Scout', description: 'Sources and signs new faces' },
      { name: 'Studio manager', description: 'Coordinates tests, digitals and photographer bookings' },
      { name: 'Accounts', description: 'Invoices, receipts and payments' },
    ];

    await queryInterface.bulkInsert('tbl_agent_types', [
      ...divisions.map((d) => ({ type: 'divisions', ...d, created_at: now, updated_at: now })),
      ...duties.map((d) => ({ type: 'duties', ...d, created_at: now, updated_at: now })),
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('tbl_agency_details', null, {});
    await queryInterface.bulkDelete('tbl_agent_types', null, {});
  },
};
