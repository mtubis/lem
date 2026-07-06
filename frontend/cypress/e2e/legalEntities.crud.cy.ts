describe('Legal Entities CRUD', () => {
  it('admin can create, edit, and delete a legal entity', () => {
    cy.login('admin@example.com');
    cy.visit('/legal-entities');

    cy.get('[data-cy=add-btn]').click();
    cy.url().should('include', '/legal-entities/new');
    cy.get('[data-cy=name]').type('Cypress LE');
    cy.get('[data-cy=submit]').click();
    cy.url().should('include', '/legal-entities');
    cy.contains('Cypress LE');

    cy.contains('Cypress LE').parents('tr').find('[data-cy^=edit-]').first().click();
    cy.get('[data-cy=name]').clear().type('Cypress LE Edited');
    cy.get('[data-cy=submit]').click();
    cy.url().should('include', '/legal-entities');
    cy.contains('Cypress LE Edited');

    cy.contains('Cypress LE Edited').parents('tr').find('[data-cy^=delete-]').first().click();
    cy.get('[data-cy=confirm-delete]').click();
    cy.contains('Cypress LE Edited').should('not.exist');
  });

  it('validates blank name', () => {
    cy.login('admin@example.com');
    cy.visit('/legal-entities/new');
    cy.get('[data-cy=name]').clear();
    cy.get('[data-cy=submit]').click();
    cy.get('[data-cy=err-name]').should('exist');
  });

  it('viewer cannot see create button', () => {
    cy.login('viewer@example.com');
    cy.visit('/legal-entities');
    cy.get('[data-cy=add-btn]').should('not.exist');
  });

  it('navbar does not offer a legal entity creation link', () => {
    cy.login('admin@example.com');
    cy.visit('/legal-entities');
    cy.get('nav').should('not.contain', '+ New LE');
    cy.get('nav a[href="/legal-entities/new"]').should('not.exist');

    cy.login('editor@example.com');
    cy.visit('/legal-entities');
    cy.get('nav').should('not.contain', '+ New LE');
    cy.get('nav a[href="/legal-entities/new"]').should('not.exist');

    // The page-level create action and its route remain untouched.
    cy.get('[data-cy=add-btn]').should('exist');
  });
});