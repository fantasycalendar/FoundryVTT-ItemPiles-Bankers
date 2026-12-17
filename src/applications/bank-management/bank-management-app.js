import SvelteApp from "../svelte-app.js";
import BankManagementShell from "./bank-management-shell.svelte";
import * as lib from "../../lib.js";

export default class BankManagementApp extends SvelteApp {

  static SHELL = BankManagementShell;

  /** @inheritdoc */
  static DEFAULT_OPTIONS = {
    window: {
      resizable: true,
      minimizable: true
    },
    position: {
      width: 900,
      height: 500
    }
  };

  constructor(options = {}) {
    super({
      id: `item-piles-management-${options.bankerActor?.id}-${foundry.utils.randomID()}`,
      window: { title: options.bankerActor?.name ?? "" },
      ...options,
    });
  }

  static getActiveApp(id = "") {
    return lib.getActiveApps(`item-piles-management-${id}`, true);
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

  /** @override */
  _getHeaderControls() {
    const controls = super._getHeaderControls();
    if (!game.user.isGM) return controls;
    const hideLabel = lib.getItemPileSetting("hideActorHeaderText");
    return [
      {
        icon: "fas fa-user",
        label: hideLabel ? "" : "ITEM-PILES.Inspect.OpenSheet",
        action: "item-piles-open-actor-sheet",
        onClick: () => {
          this.options.bankerActor.sheet.render(true, { focus: true, bypassItemPiles: true });
        }
      },
      {
        icon: "fas fa-box-open",
        label: hideLabel ? "" : "ITEM-PILES.HUD.Configure",
        action: "item-piles-configure-pile",
        onClick: () => {
          game.itempiles.API.showItemPileConfig(this.options.bankerActor);
        }
      },
      ...controls
    ];
  }

}
