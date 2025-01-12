export default {
    install: (app) => {
        app.config.globalProperties.$count = () => 0
    }
}