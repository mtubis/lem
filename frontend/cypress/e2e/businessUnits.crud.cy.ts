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
});