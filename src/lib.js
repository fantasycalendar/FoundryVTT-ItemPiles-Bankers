import CONSTANTS from "./constants.js";
import BankerSocket from "./sockets.js";
import BankTellerApp from "./applications/bank-teller/bank-teller-app.js";
import BankManagementApp from "./applications/bank-management/bank-management-app.js";

export function bankTellerRendered(itemPile) {

	const bankerActor = itemPile?.actor ?? itemPile;

	const flags = bankerActor.getFlag("item-piles", 'data');

	if (flags?.type !== "banker") return;

	if (!game.user.character) {

		if (game.user.isGM) {
			BankManagementApp.show({ bankerActor });
			return false;
		}

		ui.notifications.error("You must assign a character to your account, please go to the player configuration and select a character.")
		setTimeout(() => {
			new foundry.applications.sheets.UserConfig({ document: game.user }).render({ force: true });
		}, 100)
		return false;
	}

	const maxVaults = flags?.maxVaults ?? 1;

	const vaults = getVaults({ userId: game.user.id, bankerActor });
	if (maxVaults === 1 && vaults.length === 1) {
		game.itempiles.API.renderItemPileInterface(vaults[0], { inspectingTarget: game.user.character });
	} else {
		BankTellerApp.show({ bankerActor });
	}

	return false;

}

export function evaluateFormula(formula, data, warn = true) {
	const rollFormula = Roll.replaceFormulaData(formula, data, { warn });
	const roll = new Roll(rollFormula);
	return roll.evaluateSync ? roll.evaluateSync() : roll.evaluate({ async: false });
}

export function getVaults({ userId = false, bankerActor = false } = {}) {
	let bankVaults = false;
	if (userId) {
		bankVaults = (bankVaults || game.actors).filter(actor => actor.getFlag(CONSTANTS.MODULE_NAME, 'vaultUserId') === userId);
	}
	if (bankerActor) {
		bankVaults = (bankVaults || game.actors).filter(actor => actor.getFlag(CONSTANTS.MODULE_NAME, 'bankerActorId') === bankerActor.id)
	}
	return bankVaults;
}

export function getCostOfVault(bankerActor) {

	const totalVaults = getVaults({ userId: game.user.id });
	const currentVaults = getVaults({ bankerActor, userId: game.user.id });
	const flags = bankerActor.getFlag("item-piles", 'data');
	const baseVaultCost = flags?.vaultCostFormula || CONSTANTS.DEFAULT_VAULT_COST_FORMULA;

	const vaultTotal = evaluateFormula(baseVaultCost, {
		vaults: currentVaults.length,
		totalVaults: totalVaults.length
	}).total;

	if (vaultTotal === 0) {
		return { vaultPrice: false, canBuy: true };
	}

	const vaultPrice = vaultTotal + "GP";

	const canBuy = game.user.character ? game.itempiles.API.getPaymentData(vaultPrice, {
		target: game.user.character
	})?.canBuy : false

	return { vaultPrice, canBuy };

}

export function getVaultFolderPath(bankerActor) {

	const flags = bankerActor.getFlag("item-piles", 'data');

	const folderName = flags?.folderName || CONSTANTS.DEFAULT_FOLDER_NAME;

	const bankerData = Object.assign({}, bankerActor.getRollData(), { name: bankerActor.name });

	const folderPath = folderName
		.split("/")
		.map(part => part.trim())
		.filter(part => part.length)
		.map(part => Roll.replaceFormulaData(part, {
			banker: bankerData,
			user: game.user.toObject()
		}, {
			warn: false
		}))
		.filter(part => part.length);

	if (!folderPath.length) {
		return [bankerActor.name, game.user.name];
	}

	return folderPath;

}

export async function createNewVault(bankerActor, vaultName) {

	const { vaultPrice, canBuy } = getCostOfVault(bankerActor);

	if (!canBuy) return;

	const flags = bankerActor.getFlag("item-piles", 'data');

	const folderPath = getVaultFolderPath(bankerActor);

	const sceneId = game.user.viewedScene ?? game.scenes.current?.id;

	if (!sceneId) {
		ui.notifications.error("You must be viewing a scene to open a new vault.");
		return false;
	}

	const result = await game.itempiles.API.createItemPile({
		actor: vaultName,
		createActor: true,
		sceneId,
		itemPileFlags: CONSTANTS.GET_VAULT_DEFAULTS(bankerActor),
		actorOverrides: {
			img: flags?.defaultImage || "icons/svg/item-bag.svg",
			[CONSTANTS.FLAG]: {
				vaultUserId: game.user.id,
				bankerActorId: bankerActor.id,
			}
		}
	});

	if (!result.actorUuid) return false;

	await BankerSocket.FUNCTIONS.MOVE_VAULT_TO_FOLDER(result.actorUuid, folderPath);

	const bankVault = await fromUuid(result.actorUuid);

	if (!bankVault) return false;

	if (vaultPrice) {
		await game.itempiles.API.removeCurrencies(game.user.character, vaultPrice);
	}

	return bankVault;

}


export function getActiveApps(id, single = false) {
	const states = foundry.applications.api.ApplicationV2.RENDER_STATES;
	const apps = [
		...Object.values(ui.windows),
		...foundry.applications.instances.values()
	].filter(app => app.id?.startsWith(id) && (app.state ?? app._state) > states.CLOSED);
	if (single) {
		return apps?.[0] ?? false;
	}
	return apps;
}


export function getSetting(key, localize = false) {
	const value = game.settings.get(CONSTANTS.MODULE_NAME, key);
	if (localize) return game.i18n.localize(value);
	return value;
}


export function getItemPileSetting(key, localize = false) {
	const value = game.settings.get("item-piles", key);
	if (localize) return game.i18n.localize(value);
	return value;
}


export function setSetting(key, value) {
	return game.settings.set(CONSTANTS.MODULE_NAME, key, value);
}


export function vaultItemRightClicked(item, contextMenu, vault) {
	if (!game.user.isGM) return;

	const bankerActorId = vault.getFlag(CONSTANTS.MODULE_NAME, 'bankerActorId');
	if (!bankerActorId) return;

	const bankerActor = game.actors.get(bankerActorId);
	if (!bankerActor) return;

	const userId = vault.getFlag(CONSTANTS.MODULE_NAME, 'vaultUserId');
	if (!userId) return;

	const user = game.users.get(userId);
	if (!user) return;

	contextMenu.push({
		icon: 'fas fa-handcuffs', label: "Confiscate", onPress: async () => {
			const since = Date.now();
			await game.itempiles.API.transferItems(vault, bankerActor, [item]);
			await markVaultLogAsConfiscated(vault, since);
			bankerActor.sheet.render(true, { focus: true, bypassItemPiles: true });
			ui.notifications.warn(`"${item.name}" was confiscated from ${user.name}'s "${vault.name}" vault and put in ${bankerActor.name}'s inventory`, { permanent: true });
		}
	});
}

/**
 * Item Piles does not forward a custom vault log action through transferItems, so the item would be logged as a
 * regular withdrawal. Rewrite the entries created by this confiscation so the vault log shows the confiscation.
 * @param {Actor} vault
 * @param {number} since
 */
async function markVaultLogAsConfiscated(vault, since) {
	const log = vault.getFlag("item-piles", "log");
	if (!Array.isArray(log) || !log.length) return;
	let changed = false;
	for (const entry of log) {
		if (entry.date >= since && entry.action === "withdrew") {
			entry.action = "confiscated";
			changed = true;
		}
	}
	if (changed) {
		await vault.update({ "flags.item-piles.log": log });
	}
}
