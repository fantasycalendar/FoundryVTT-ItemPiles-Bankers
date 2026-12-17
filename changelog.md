# Item Piles: Bankers Changelog

## Version 1.2.0

- Added support for Foundry V14, which is now the minimum supported version (issue #5)
- Replaced socketlib with Foundry's native query system, `CONFIG.queries` and `User#query`
- Fixed new vault folders being created in the root of the Actors directory instead of the configured folder path (issue #4)
  - Vault folders are now resolved and created by the module, matching folders by name, type and parent, and the new vault actor is moved into the resolved folder
  - The default folder path is used when the banker's folder name setting is missing, and `@banker.name` and `@user.name` are always resolved
- Ported the bank teller window, the bank management window and the vault dialogs to the Foundry V2 application framework (`ApplicationV2` and `DialogV2`), removing the deprecated V1 application usage and the `TJSProseMirror` editor of the management window
- Fixed the bank management window opening a new window every time it was requested
- Fixed the bank management window throwing an error when a vault was created or deleted while it was open
- Fixed the bank management window reporting no free space for the selected vaults when it was opened
- Fixed the bank teller failing to open for a banker without a vault cost formula, and the "New Vault" option disappearing for a banker without a maximum vault count
- Fixed the vault purchase and rename buttons being re-enabled before the operation completed, which allowed duplicate purchases
- Fixed vault purchases not charging the player when the new vault actor was not yet available to the client
- Fixed vault purchases failing when the player had no viewed scene
- Fixed confiscated items being logged as regular withdrawals in the vault log
- Fixed the module manifest readme and issue links pointing at the retired repository
- Updated the build toolchain to `@typhonjs-fvtt/runtime` 0.2.x and Vite 5
- Requires Item Piles 3.4.0 or newer
