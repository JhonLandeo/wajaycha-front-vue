/**
 * Credentials come from `cypress.env.json` (git-ignored) or CYPRESS_* env vars.
 * The happy-path test is skipped when they are absent so the suite stays
 * runnable without a seeded account.
 */
const email = Cypress.env('USER_EMAIL')
const password = Cypress.env('USER_PASSWORD')

describe('Login', () => {
  it('redirects an unauthenticated visitor to the login page', () => {
    cy.visit('/')

    cy.location('pathname').should('eq', '/login')
  })

  it('keeps the user on the login page when the credentials are rejected', () => {
    cy.login('nobody@example.com', 'definitely-not-the-password')

    cy.location('pathname').should('eq', '/login')
  })

  it('sends a user with valid credentials to the dashboard', function () {
    if (!email || !password) {
      this.skip()
    }

    cy.login(email, password)

    cy.location('pathname').should('eq', '/dashboard')
  })
})
