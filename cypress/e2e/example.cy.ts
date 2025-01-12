// https://on.cypress.io/api

describe('My First Test', () => {
  it('visits the app root url', () => {
    cy.visit('/')
    cy.contains('h1', 'You did it!')
  })
})

// describe('Test name', () => {
  
// })
// cy.visit('/')
// cy.url()
// cy.should('have.css', 'color', '#fff')
// cy.request('POST', 'uri', {})