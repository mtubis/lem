describe('Role-based permissions', () => {
  it('admin sees add button on all resource pages', () => {
    cy.login('admin@example.com');
    cy.visit('/legal-entities');
    cy.get('[data-cy=add-btn]').should('exist');
    cy.visit('/business-units');
    cy.get('[data-cy=add-btn]').should('exist');
    cy.visit('/services');
    cy.get('[data-cy=add-btn]').should('exist');
  });

  it('editor sees add button but no delete', () => {
    cy.login('editor@example.com');
    cy.visit('/legal-entities');
    cy.get('[data-cy=add-btn]').should('exist');
    cy.get('body').then(($body) => {
      if ($body.find('[data-cy^=delete-]').length > 0) {
        throw new Error('Editor should not see delete buttons');
      }
    });
  });

  it('viewer sees no add or delete buttons', () => {
    cy.login('viewer@example.com');
    cy.visit('/legal-entities');
    cy.get('[data-cy=add-btn]').should('not.exist');
    cy.get('body').then(($body) => {
      if ($body.find('[data-cy^=delete-]').length > 0) {
        throw new Error('Viewer should not see delete buttons');
      }
    });
  });

  it('viewer is blocked from create routes by RoleGuard', () => {
    cy.login('viewer@example.com');
    cy.visit('/legal-entities/new');
    cy.contains('403 — Forbidden');
  });
});