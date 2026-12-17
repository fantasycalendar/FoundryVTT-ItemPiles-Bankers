# Item Piles: Bankers Changelog

## Version 1.2.0

- Added support for Foundry V14, with Foundry V13 as the minimum supported version (issue #5)
- Replaced socketlib with Foundry's native query system, `CONFIG.queries` and `User#query`
- Fixed new vault folders being created in the root of the Actors directory instead of the configured folder path (issue #4)
  - Vault folders are now resolved and created by the module, matching folders by name, type and parent, and the new vault actor is moved into the resolved folder
  - The default folder path is used when the banker's folder name setting is missing, and `@banker.name` and `@user.name` are always resolved
- Updated the build toolchain to `@typhonjs-fvtt/runtime` 0.2.x, `@typhonjs-fvtt/standard` 0.2.x and Vite 5
