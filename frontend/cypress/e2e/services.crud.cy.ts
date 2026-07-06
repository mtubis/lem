describe('Services CRUD', () => {
  it('admin can create a service', () => {
    cy.login('admin@example.com');
    cy.visit('/services');

    cy.get('[data-cy=add-btn]').click();
    cy.get('[data-cy=name]').select('Streaming');
    cy.get('[data-cy=business_unit_id]').then((select) => {
      cy.wrap(select).select(select.find('option').eq(1).val() as string);
    });
    cy.get('[data-cy=start_date]').type('2024-01-01');
    cy.get('[data-cy=submit]').click();
    cy.url().should('include', '/services');
    cy.contains('Streaming');
  });

  it('viewer cannot create', () => {
    cy.login('viewer@example.com');
    cy.visit('/services');
    cy.get('[data-cy=add-btn]').should('not.exist');
  });

  it('editing an already-ended service does not flip its raw status', () => {
    cy.login('admin@example.com');

    // Set up an ACTIVE legal entity + ACTIVE business unit, and an ACTIVE
    // service whose validity period already ended — so its effective status
    // reads INACTIVE even though its raw stored status is still ACTIVE.
    cy.request('POST', '/api/legal-entities', { name: 'LE Cypress raw-status', status: 'ACTIVE' }).then((leRes) => {
      cy.request('POST', '/api/business-units', {
        name: 'BU Cypress raw-status',
        status: 'ACTIVE',
        legal_entity_id: leRes.body.id,
        end_date: null,
      }).then((buRes) => {
        cy.request('POST', '/api/services', {
          name: 'Streaming',
          status: 'ACTIVE',
          start_date: '2024-01-01',
          end_date: '2024-06-30',
          business_unit_id: buRes.body.id,
        }).then((svcRes) => {
          const svcId = svcRes.body.id;
          // Sanity check on the setup: effective status is dragged down by the
          // lapsed validity period, but the raw stored status is still ACTIVE.
          expect(svcRes.body.status).to.eq('INACTIVE');
          expect(svcRes.body.raw_status).to.eq('ACTIVE');

          cy.visit(`/services/${svcId}/edit`);
          // The form must prefill from the raw status, not the effective one.
          cy.get('[data-cy=status]').should('have.value', 'ACTIVE');

          // Change only the name, leave the status field untouched, and save.
          cy.get('[data-cy=name]').select('Odds');
          cy.get('[data-cy=submit]').click();
          cy.url().should('include', '/services');

          // The raw stored status must still be ACTIVE after this round-trip.
          cy.request('GET', `/api/services/${svcId}`).then((afterRes) => {
            expect(afterRes.body.raw_status).to.eq('ACTIVE');
            expect(afterRes.body.status).to.eq('INACTIVE');
          });
        });
      });
    });
  });
});