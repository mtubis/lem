describe('Authentication', () => {
  it('shows login page for unauthenticated users', () => {
    cy.visit('/');
    cy.url().should('include', '/login');
    cy.get('h1').should('contain', 'Sign in');
  });

  it('logs in as admin and redirects to dashboard', () => {
    cy.visit('/login');
    cy.get('[data-cy=email]').clear().type('admin@example.com');
    cy.get('[data-cy=password]').clear().type('password123');
    cy.get('[data-cy=login-submit]').click();
    cy.url().should('include', '/dashboard');
    cy.contains('Welcome, admin@example.com');
  });

  it('rejects invalid credentials', () => {
    cy.visit('/login');
    cy.get('[data-cy=email]').clear().type('admin@example.com');
    cy.get('[data-cy=password]').clear().type('wrong');
    cy.get('[data-cy=login-submit]').click();
    cy.get('[data-cy=login-error]').should('contain', 'Invalid credentials');
  });

  it('logout returns to login page', () => {
    cy.login('admin@example.com');
    cy.visit('/dashboard');
    cy.contains('Logout').click();
    cy.url().should('include', '/login');
  });
});