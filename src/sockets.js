import CONSTANTS from "./constants.js";
import { getVaultFolderPath } from "./lib.js";

export default class BankerSocket {

  static HANDLERS = {
    RENAME_VAULT: `${CONSTANTS.MODULE_NAME}.renameVault`,
    GET_VAULT_FOLDER: `${CONSTANTS.MODULE_NAME}.getVaultFolder`
  }

  static BINDINGS = {
    [this.HANDLERS.RENAME_VAULT]: async ({ vaultActorUuid, newName }, { user }) => {
      const vaultActor = await fromUuid(vaultActorUuid);
      const ownerId = vaultActor?.getFlag(CONSTANTS.MODULE_NAME, "vaultUserId");
      if (!user || !ownerId || (!user.isGM && ownerId !== user.id)) {
        throw new Error("Cannot rename this vault.");
      }
      await vaultActor.update({ name: newName });
      return newName;
    },
    [this.HANDLERS.GET_VAULT_FOLDER]: async ({ bankerActorUuid }, { user }) => {
      const banker = await fromUuid(bankerActorUuid);
      if (!user || banker?.getFlag("item-piles", "data")?.type !== "banker") {
        throw new Error("Cannot resolve a vault folder for this banker.");
      }
      const folder = await BankerSocket._getOrCreateFolderPath(getVaultFolderPath(banker, user));
      return folder?.id ?? null;
    }
  }

  static FUNCTIONS = {
    RENAME_VAULT: (vaultActor, newName) => {
      return BankerSocket._executeAsGM(BankerSocket.HANDLERS.RENAME_VAULT, { vaultActorUuid: vaultActor.uuid, newName });
    },
    GET_VAULT_FOLDER: (bankerActorUuid) => {
      return BankerSocket._executeAsGM(BankerSocket.HANDLERS.GET_VAULT_FOLDER, { bankerActorUuid });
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
      return BankerSocket.BINDINGS[handler](queryData, { user: game.user });
    }
    return gm.query(handler, queryData);
  }

  static initialize() {
    for (const [handler, callback] of Object.entries(this.BINDINGS)) {
      CONFIG.queries[handler] = (data, { user }) => {
        const sender = typeof user === "string" ? game.users.get(user) : user;
        return callback(data, { user: sender });
      };
    }
  }

}
