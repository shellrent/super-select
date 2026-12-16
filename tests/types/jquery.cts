import $ = require('jquery')
import adapter = require('@shellrent/super-select/jquery')
adapter.registerJQuery($)
$('#country').superSelect('update', { liveSearch: false })
