import api = require('@shellrent/super-select')
const instance = new api.SuperSelect('#country', { liveSearch: true })
const changed: boolean = instance.update({ showTick: true }) && instance.refresh()
// @ts-expect-error Unknown option.
instance.update({ search: true })
api.init()
void [changed, api.VERSION]
