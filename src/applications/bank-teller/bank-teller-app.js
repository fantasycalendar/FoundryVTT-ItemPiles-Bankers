import SvelteApp from "../svelte-app.js";
import BankTellerShell from "./bank-teller-shell.svelte";
import * as lib from "../../lib.js";

export default class BankTellerApp extends SvelteApp {

  static SHELL = BankTellerShell;

  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    window: {
      resizable: false,
      minimizable: true
    },
    position: {
      width: 450,
      height: "auto",
      top: window.innerHeight / 1.75
    }
  };

  constructor(options = {}) {
    super({
      id: `item-piles-bankers-${options.bankerActor?.id}-${foundry.utils.randomID()}`,
      window: { title: options.bankerActor?.name ?? "" },
      ...options,
    });
  }

  static getActiveApp(id = "") {
    return lib.getActiveApps(`item-piles-bankers-${id}`, true);
  }

  static async show(options = {}) {
    const app = this.getActiveApp(options.bankerActor.id);
    if (app) {
      app.bringToFront();
      return;
    }
    return new Promise((resolve) => {
      options.resolve = resolve;
      new this(options).render({ force: true });
    })
  }

}
