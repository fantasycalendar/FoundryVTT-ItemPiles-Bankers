import CONSTANTS from "./constants.js";

export default class BankerSocket {

  static HANDLERS = {
    RENAME_VAULT: `${CONSTANTS.MODULE_NAME}.renameVault`
  }

  static BINDINGS = {
    [this.HANDLERS.RENAME_VAULT]: async ({ vaultActorUuid, newName }) => {
      const vaultActor = fromUuidSync(vaultActorUuid);
      await vaultActor.update({ name: newName });
      return newName;
    }
  }

  static FUNCTIONS = {
    RENAME_VAULT: (vaultActor, newName) => {
      return BankerSocket._executeAsGM(BankerSocket.HANDLERS.RENAME_VAULT, { vaultActorUuid: vaultActor.uuid, newName });
    }
  }

  static _executeAsGM(handler, queryData) {
    const gm = game.users.activeGM;
    if (!gm) {
      return Promise.reject(new Error(`No active GM available to handle ${handler}`));
    }
    if (gm === game.user) {
      return BankerSocket.BINDINGS[handler](queryData);
    }
    return gm.query(handler, queryData);
  }

  static initialize() {
    for (const [handler, callback] of Object.entries(this.BINDINGS)) {
      CONFIG.queries[handler] = callback;
    }
  }

}
