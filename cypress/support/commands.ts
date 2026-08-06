/// <reference types="cypress" />

declare global {
  namespace Cypress {
    interface Chainable {
      /**
       * Fills in the login form and submits it.
       *
       * Deliberately asserts nothing about the outcome: callers decide whether
       * they expect a redirect to the dashboard or to stay on the login page.
       */
      login(email: string, password: string): Chainable<void>
    }
  }
}

Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/login')
  cy.get('#email').type(email)
  cy.get('#password').type(password)
  // The password-visibility toggle is the first button inside the form, so the
  // submit button has to be targeted explicitly.
  cy.get('button[type="submit"]').click()
})

export {}
