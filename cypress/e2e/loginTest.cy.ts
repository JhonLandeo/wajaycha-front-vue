describe('Login', () => {
    it('user can not access to protected', () => {
        cy.visit('/')
        cy.url().should('eq', 'http://localhost:5173/login')
    })
    it('user with wrong credentials', () => {
        cy.visit('/login')
        cy.get('#email').type('jhon@gmail.com')
        cy.get('#password').type('Landeo10-.,')
        cy.get('button').click()
    })
    it('user can successfully')
})