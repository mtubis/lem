/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      login(email: string, password?: string): Chainable;
      resetDb(): Chainable;
    }
  }
}

Cypress.Commands.add('login', (email: string, password: string = 'password123') => {
  cy.request({
    method: 'POST',
    url: '/api/login',
    body: { email, password },
    headers: { 'Content-Type': 'application/json' },
  }).then((resp) => {
    expect(resp.status).to.eq(200);
    window.localStorage.setItem('cypress_user', JSON.stringify(resp.body));
  });
});

Cypress.Commands.add('resetDb', () => {
  cy.request({
    method: 'POST',
    url: '/api/_test/reset',
    headers: { 'Content-Type': 'application/json' },
  }).then((resp) => {
    expect(resp.status).to.eq(200);
  });
});

beforeEach(() => {
  cy.resetDb();
});