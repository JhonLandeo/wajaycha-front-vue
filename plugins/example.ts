export default {
    install: (app, options) => {
        app.config.globalProperties.$count = () => 0
    }
}