describe('Dashboard', () => {
  it('shows non-zero counters when navigating straight to the dashboard', () => {
    cy.login('admin@example.com');
    cy.visit('/dashboard');

    // Fixtures always load 10 legal entities, ~30 business units, ~80 services.
    // Assert non-zero (rather than exact counts) so this stays stable if the
    // fixture generation numbers change. `.should(callback)` (not `.then()`)
    // is required here so Cypress retries the assertion until the async
    // fetch dispatched on mount resolves and the count updates from 0.
    cy.get('[data-cy=card-legal-entities] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
    cy.get('[data-cy=card-business-units] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
    cy.get('[data-cy=card-services] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
  });

  it('shows the same counters when arriving at "/" directly', () => {
    cy.login('viewer@example.com');
    cy.visit('/');

    cy.get('[data-cy=card-legal-entities] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
    cy.get('[data-cy=card-business-units] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
    cy.get('[data-cy=card-services] .count').invoke('text').should((text) => {
      expect(Number(text)).to.be.greaterThan(0);
    });
  });
});
