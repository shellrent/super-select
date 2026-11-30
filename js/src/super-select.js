import BaseComponent from './base-component.js'
import { listenOutside, registerComponent } from './data-api.js'
import { validateLabels } from './util/labels.js'
import { resolveMode } from './util/mode.js'

/**
 * Constants
 */

const NAME = 'super-select'

// The options of the later modes are already typed, so that the mode can be resolved;
// their content is defined by the tasks that implement them (#7, #8, #9).
const Default = {
  autocomplete: null,
  labels: {},
  locale: 'default',
  remote: null,
  tags: null
}

const DefaultType = {
  autocomplete: '(null|boolean|object)',
  labels: 'object',
  locale: 'string',
  remote: '(null|boolean|object)',
  tags: '(null|boolean|object)'
}

/**
 * Class definition
 */

class SuperSelect extends BaseComponent {
  constructor(element, config) {
    super(element, config)
    if (!this._element) {
      return
    }
    // The document listeners shared by every instance exist from the first one (#1).
    listenOutside()
    this._renderView(this._config, null)
  }

  // Getters
  static get Default() {
    return Default
  }

  static get DefaultType() {
    return DefaultType
  }

  static get NAME() {
    return NAME
  }

  /** 'dropdown', 'remote', 'tags' or 'autocomplete', from the element and the options. */
  get mode() {
    return this._element ? resolveMode(this._source, this._config) : null
  }

  // Private
  _validateConfig(config) {
    resolveMode(this._source, config)
    return validateLabels(config)
  }

  // The interface of each mode is built by the tasks that implement it, starting from
  // the dropdown (#2). Until then the view is empty and the element is left as it is.
  _prepareView() {}

  _buildView() {}

  _applyHostState() {}

  _bindView() {}
}

registerComponent(SuperSelect)

export default SuperSelect
