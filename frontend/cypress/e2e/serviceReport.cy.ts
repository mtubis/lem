describe('Service Report', () => {
  // Creates two isolated LE -> BU -> Service chains via direct API calls (as
  // admin), with distinctive names, so assertions can be scoped to rows that
  // can't collide with fixture-generated data.
  const seed = () => {
    return cy.login('admin@example.com').then(() => {
      return cy.request('POST', '/api/legal-entities', { name: 'ReportTest LE A', status: 'ACTIVE' }).then((leA) => {
        return cy.request('POST', '/api/business-units', {
          name: 'ReportTest BU A',
          status: 'ACTIVE',
          legal_entity_id: leA.body.id,
          end_date: null,
        }).then((buA) => {
          return cy.request('POST', '/api/services', {
            name: 'Streaming',
            status: 'ACTIVE',
            start_date: '2024-01-01',
            end_date: null,
            business_unit_id: buA.body.id,
          }).then(() => {
            return cy.request('POST', '/api/legal-entities', { name: 'ReportTest LE B', status: 'ACTIVE' }).then((leB) => {
              return cy.request('POST', '/api/business-units', {
                name: 'ReportTest BU B',
                status: 'ACTIVE',
                legal_entity_id: leB.body.id,
                end_date: null,
              }).then((buB) => {
                return cy.request('POST', '/api/services', {
                  name: 'Odds',
                  status: 'INACTIVE',
                  start_date: '2024-01-01',
                  end_date: null,
                  business_unit_id: buB.body.id,
                });
              });
            });
          });
        });
      });
    });
  };

  it('is reachable via the navbar', () => {
    cy.login('admin@example.com');
    cy.visit('/dashboard');
    cy.contains('nav a', 'Service Report').click();
    cy.url().should('include', '/reports/services');
    cy.contains('h1', 'Service Report');
  });

  it('shows joined service, business unit, and legal entity data', () => {
    seed();
    cy.visit('/reports/services');

    cy.contains('tr', 'ReportTest BU A').within(() => {
      cy.contains('Streaming');
      cy.contains('ReportTest LE A');
    });

    cy.contains('tr', 'ReportTest BU B').within(() => {
      cy.contains('Odds');
      cy.contains('ReportTest LE B');
    });
  });

  it('filters by business unit', () => {
    seed();
    cy.visit('/reports/services');

    cy.get('[data-cy=filter-business-unit]').select('ReportTest BU A');

    cy.contains('tr', 'ReportTest BU A').should('exist');
    cy.contains('tr', 'ReportTest BU B').should('not.exist');
  });

  it('filters by legal entity', () => {
    seed();
    cy.visit('/reports/services');

    cy.get('[data-cy=filter-legal-entity]').select('ReportTest LE B');

    cy.contains('tr', 'ReportTest BU B').should('exist');
    cy.contains('tr', 'ReportTest BU A').should('not.exist');
  });

  it('filters by service status', () => {
    seed();
    cy.visit('/reports/services');

    cy.get('[data-cy=filter-status]').select('ACTIVE');
    cy.contains('tr', 'ReportTest BU A').should('exist');
    cy.contains('tr', 'ReportTest BU B').should('not.exist');

    cy.get('[data-cy=filter-status]').select('INACTIVE');
    cy.contains('tr', 'ReportTest BU B').should('exist');
    cy.contains('tr', 'ReportTest BU A').should('not.exist');
  });
});
