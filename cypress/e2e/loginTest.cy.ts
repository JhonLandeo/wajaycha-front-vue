describe('Login', () => {
    beforeEach( () => {
        cy.login('jhon@gmail.com', 'Landeo10-.,')
    })
    it('user can not access to protected', () => {
        cy.visit('/')
        cy.url().should('eq', 'http://localhost:5173/login')
    })
    it('user with wrong credentials', () => {
        cy.visit('/login')
        cy.login('jhon@gmail.com', 'Landeo10-.,')
    })
    it('user can successfully')
})