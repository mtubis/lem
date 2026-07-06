describe('Business Unit Report', () => {
  const seed = () => {
    const suffix = Cypress._.random(100000, 999999);

    const data = {
      leA: `BUReport LE A ${suffix}`,
      leB: `BUReport LE B ${suffix}`,
      buA: `BUReport BU A ${suffix}`,
      buB: `BUReport BU B ${suffix}`,
      serviceA: 'Streaming',
      serviceB: 'Odds',
    };

    return cy.login('admin@example.com').then(() => {
      return cy
        .request('POST', '/api/legal-entities', {
          name: data.leA,
          status: 'ACTIVE',
        })
        .then((leA) => {
          return cy
            .request('POST', '/api/business-units', {
              name: data.buA,
              status: 'ACTIVE',
              legal_entity_id: leA.body.id,
              end_date: null,
            })
            .then((buA) => {
              return cy
                .request('POST', '/api/services', {
                  name: data.serviceA,
                  status: 'ACTIVE',
                  start_date: '2024-01-01',
                  end_date: null,
                  business_unit_id: buA.body.id,
                })
                .then(() => {
                  return cy
                    .request('POST', '/api/legal-entities', {
                      name: data.leB,
                      status: 'INACTIVE',
                    })
                    .then((leB) => {
                      return cy
                        .request('POST', '/api/business-units', {
                          name: data.buB,
                          status: 'INACTIVE',
                          legal_entity_id: leB.body.id,
                          end_date: null,
                        })
                        .then((buB) => {
                          return cy
                            .request('POST', '/api/services', {
                              name: data.serviceB,
                              status: 'INACTIVE',
                              start_date: '2024-01-01',
                              end_date: null,
                              business_unit_id: buB.body.id,
                            })
                            .then(() => data);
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

    cy.contains('nav a', 'Business Unit Report').click();

    cy.url().should('include', '/reports/business-units');
    cy.contains('h1', 'Business Unit Report');
  });

  it('shows joined business unit, legal entity, legal entity status, business unit status, and service data', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.contains('tr', data.buA).within(() => {
        cy.contains(data.leA);
        cy.contains('ACTIVE');
        cy.contains(data.serviceA);
      });

      cy.contains('tr', data.buB).within(() => {
        cy.contains(data.leB);
        cy.contains('INACTIVE');
        cy.contains(data.serviceB);
      });
    });
  });

  it('filters by legal entity', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-legal-entity]').select(data.leB);

      cy.contains('tr', data.buB).should('exist');
      cy.contains('tr', data.buA).should('not.exist');
    });
  });

  it('filters by legal entity status', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-legal-entity-status]').select('ACTIVE');

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');

      cy.get('[data-cy=filter-legal-entity-status]').select('INACTIVE');

      cy.contains('tr', data.buB).should('exist');
      cy.contains('tr', data.buA).should('not.exist');
    });
  });

  it('filters by business unit', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-business-unit]').select(data.buA);

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');
    });
  });

  it('filters by business unit status', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-business-unit-status]').select('ACTIVE');

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');

      cy.get('[data-cy=filter-business-unit-status]').select('INACTIVE');

      cy.contains('tr', data.buB).should('exist');
      cy.contains('tr', data.buA).should('not.exist');
    });
  });

  it('filters by service name', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-service-name]').select(data.serviceA);

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');

      cy.get('[data-cy=filter-service-name]').select(data.serviceB);

      cy.contains('tr', data.buB).should('exist');
      cy.contains('tr', data.buA).should('not.exist');
    });
  });

  it('filters by service status', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-service-status]').select('ACTIVE');

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');

      cy.get('[data-cy=filter-service-status]').select('INACTIVE');

      cy.contains('tr', data.buB).should('exist');
      cy.contains('tr', data.buA).should('not.exist');
    });
  });

  it('combines service name and service status filters on the same service', () => {
    seed().then((data) => {
      cy.visit('/reports/business-units');

      cy.get('[data-cy=filter-service-name]').select(data.serviceA);
      cy.get('[data-cy=filter-service-status]').select('ACTIVE');

      cy.contains('tr', data.buA).should('exist');
      cy.contains('tr', data.buB).should('not.exist');

      cy.get('[data-cy=filter-service-status]').select('INACTIVE');

      cy.contains('tr', data.buA).should('not.exist');
      cy.contains('tr', data.buB).should('not.exist');
    });
  });
});