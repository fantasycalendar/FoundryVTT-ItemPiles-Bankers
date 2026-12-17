/**
 * ApplicationV2 base class that mounts a Svelte component into the window content.
 * Replaces the V1 SvelteApplication of the TyphonJS runtime, which Foundry 14 deprecates.
 */
export default class SvelteApp extends foundry.applications.api.ApplicationV2 {

  /** @type {import('svelte').SvelteComponent} */
  #component;

  /** @type {HTMLElement} */
  #contentElement;

  /** @inheritdoc */
  async _renderHTML(context, options) {
    if (!this.#component) {
      this.#contentElement = document.createElement("div");
      this.#contentElement.classList.add("item-piles-bankers-content");
      this.#component = new this.constructor.SHELL({
        target: this.#contentElement,
        props: { application: this }
      });
    }
    return this.#contentElement;
  }

  /** @inheritdoc */
  _replaceHTML(result, content, options) {
    if (content.firstElementChild !== result) {
      content.replaceChildren(result);
    }
  }

  /** @inheritdoc */
  _onClose(options) {
    super._onClose(options);
    this.#component?.$destroy();
    this.#component = undefined;
    this.#contentElement = undefined;
  }

}
