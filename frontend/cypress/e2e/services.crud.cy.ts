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
});