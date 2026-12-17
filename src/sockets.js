import CONSTANTS from "./constants.js";

export default class BankerSocket {

  static HANDLERS = {
    RENAME_VAULT: `${CONSTANTS.MODULE_NAME}.renameVault`,
    MOVE_VAULT_TO_FOLDER: `${CONSTANTS.MODULE_NAME}.moveVaultToFolder`
  }

  static BINDINGS = {
    [this.HANDLERS.RENAME_VAULT]: async ({ vaultActorUuid, newName }) => {
      const vaultActor = fromUuidSync(vaultActorUuid);
      await vaultActor.update({ name: newName });
      return newName;
    },
    [this.HANDLERS.MOVE_VAULT_TO_FOLDER]: async ({ vaultActorUuid, folderPath }) => {
      const folder = await BankerSocket._getOrCreateFolderPath(folderPath);
      const vaultActor = await fromUuid(vaultActorUuid);
      if (!vaultActor) return null;
      await vaultActor.update({ folder: folder?.id ?? null });
      return folder?.id ?? null;
    }
  }

  static FUNCTIONS = {
    RENAME_VAULT: (vaultActor, newName) => {
      return BankerSocket._executeAsGM(BankerSocket.HANDLERS.RENAME_VAULT, { vaultActorUuid: vaultActor.uuid, newName });
    },
    MOVE_VAULT_TO_FOLDER: (vaultActorUuid, folderPath) => {
      return BankerSocket._executeAsGM(BankerSocket.HANDLERS.MOVE_VAULT_TO_FOLDER, { vaultActorUuid, folderPath });
    }
  }

  /**
   * Walk the folder path from the root, matching folders by name, type and parent, and create the missing ones.
   * Item Piles' own folder creation looks folders up by name only, which reuses unrelated folders (for example a
   * root folder named after the player) instead of the configured folder path.
   * @param {string[]} folderNames
   * @param {string} [type="Actor"]
   * @returns {Promise<Folder|null>}
   */
  static async _getOrCreateFolderPath(folderNames, type = "Actor") {
    let parent = null;
    for (const name of folderNames) {
      const parentId = parent?.id ?? null;
      let folder = game.folders.find(folder => {
        const folderParentId = typeof folder.folder === "string" ? folder.folder : (folder.folder?.id ?? null);
        return folder.type === type && folder.name === name && folderParentId === parentId;
      });
      if (!folder) {
        const folderData = { name, type, sorting: "a" };
        if (parentId) folderData.folder = parentId;
        folder = await Folder.create(folderData);
      }
      parent = folder;
    }
    return parent;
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
