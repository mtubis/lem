describe('Business Units CRUD', () => {
  it('admin can create a business unit', () => {
    cy.login('admin@example.com');
    cy.visit('/business-units');

    cy.get('[data-cy=add-btn]').click();
    cy.get('[data-cy=name]').type('Cypress BU');
    cy.get('[data-cy=legal_entity_id]').then((select) => {
      cy.wrap(select).select(select.find('option').eq(1).val() as string);
    });
    cy.get('[data-cy=submit]').click();
    cy.url().should('include', '/business-units');
    cy.contains('Cypress BU');
  });

  it('viewer cannot create', () => {
    cy.login('viewer@example.com');
    cy.visit('/business-units');
    cy.get('[data-cy=add-btn]').should('not.exist');
  });

  it('editing a business unit under an inactive legal entity does not flip its raw status', () => {
    cy.login('admin@example.com');

    // Set up an INACTIVE legal entity with an ACTIVE business unit under it via
    // direct API calls (same session cookie as cy.login), so the scenario is
    // deterministic rather than relying on fixture-generated data.
    cy.request('POST', '/api/legal-entities', { name: 'Inactive LE Cypress', status: 'INACTIVE' }).then((leRes) => {
      const legalEntityId = leRes.body.id;

      cy.request('POST', '/api/business-units', {
        name: 'BU Cypress raw-status test',
        status: 'ACTIVE',
        legal_entity_id: legalEntityId,
        end_date: null,
      }).then((buRes) => {
        const buId = buRes.body.id;
        // Sanity check on the setup itself: effective status is dragged down by
        // the inactive legal entity, but the raw stored status is still ACTIVE.
        expect(buRes.body.status).to.eq('INACTIVE');
        expect(buRes.body.raw_status).to.eq('ACTIVE');

        cy.visit(`/business-units/${buId}/edit`);
        // The form must prefill from the raw status, not the effective one.
        cy.get('[data-cy=status]').should('have.value', 'ACTIVE');

        // Change only the name, leave the status field untouched, and save.
        cy.get('[data-cy=name]').clear().type('BU Cypress raw-status test edited');
        cy.get('[data-cy=submit]').click();
        cy.url().should('include', '/business-units');

        // The raw stored status must still be ACTIVE after this round-trip.
        cy.request('GET', `/api/business-units/${buId}`).then((afterRes) => {
          expect(afterRes.body.raw_status).to.eq('ACTIVE');
          expect(afterRes.body.status).to.eq('INACTIVE');
        });
      });
    });
  });
});