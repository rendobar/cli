# Changelog

## [1.16.0](https://github.com/rendobar/cli/compare/v1.15.2...v1.16.0) (2026-12-28)


### Features

* image sets, formats, ratios and masks in rb generate and rb edit ([#232](https://github.com/rendobar/cli/issues/232)) ([1614d8d](https://github.com/rendobar/cli/commit/1614d8d1c9a64dcecd4e7425d56a02ee2e751364))

## [1.15.2](https://github.com/rendobar/cli/compare/v1.15.1...v1.15.2) (2026-12-18)


### Bug Fixes

* do not keep rb running when realtime cannot start ([#223](https://github.com/rendobar/cli/issues/223)) ([01dd14d](https://github.com/rendobar/cli/commit/01dd14dbf5dded62893f1f88bf4b40fe1ba081da))

## [1.15.1](https://github.com/rendobar/cli/compare/v1.15.0...v1.15.1) (2026-12-07)


### Bug Fixes

* sync the bundled integration prompt with the shorter template ([#208](https://github.com/rendobar/cli/issues/208)) ([7af586b](https://github.com/rendobar/cli/commit/7af586bbcd915fad6a02a53133e8b0d9d5f874d7))

## [1.15.0](https://github.com/rendobar/cli/compare/v1.14.0...v1.15.0) (2026-11-29)


### Features

* **ffmpeg:** add --gpu to name the GPU card a job starts on ([#201](https://github.com/rendobar/cli/issues/201)) ([afa7bfa](https://github.com/rendobar/cli/commit/afa7bfa469ed790c4f1e36cab3f120c12f4f4e83))

## [1.14.0](https://github.com/rendobar/cli/compare/v1.13.1...v1.14.0) (2026-10-10)


### Features

* keep output.file.sha256 in job results ([#174](https://github.com/rendobar/cli/issues/174)) ([cd01e8d](https://github.com/rendobar/cli/commit/cd01e8d72cd4c03ca44629b309a54da7a40b614b))

## [1.13.1](https://github.com/rendobar/cli/compare/v1.13.0...v1.13.1) (2026-09-13)


### Bug Fixes

* count rb storage list and ls in usage telemetry ([ab53e46](https://github.com/rendobar/cli/commit/ab53e46442d7df0b662ae9dc3fd7940e3e490873))
* encode %, ? and # in rb storage URIs ([ab53e46](https://github.com/rendobar/cli/commit/ab53e46442d7df0b662ae9dc3fd7940e3e490873))

## [1.13.0](https://github.com/rendobar/cli/compare/v1.12.4...v1.13.0) (2026-09-13)


### Features

* connected storage in rb ([#159](https://github.com/rendobar/cli/issues/159)) ([dc4ef49](https://github.com/rendobar/cli/commit/dc4ef49c91a75966b9e17c011f2bc3b9aa37fcaa))

## [1.12.4](https://github.com/rendobar/cli/compare/v1.12.3...v1.12.4) (2026-09-13)


### Bug Fixes

* treat storage:// and asset:// inputs as remote, not local files ([#156](https://github.com/rendobar/cli/issues/156)) ([5770a3d](https://github.com/rendobar/cli/commit/5770a3d8075fa6cc29fc328a88745c36ea22d52a))

## [1.12.3](https://github.com/rendobar/cli/compare/v1.12.2...v1.12.3) (2026-09-01)


### Bug Fixes

* report the CLI version in the client header ([#148](https://github.com/rendobar/cli/issues/148)) ([24204d5](https://github.com/rendobar/cli/commit/24204d510fe983b7aaade374514164fc30935c40))

## [1.12.2](https://github.com/rendobar/cli/compare/v1.12.1...v1.12.2) (2026-09-01)


### Bug Fixes

* request the current scope vocabulary at login ([#145](https://github.com/rendobar/cli/issues/145)) ([77a4a61](https://github.com/rendobar/cli/commit/77a4a617eece2326c557bf3a6934d5f66923af69))

## [1.12.1](https://github.com/rendobar/cli/compare/v1.12.0...v1.12.1) (2026-08-15)


### Bug Fixes

* refresh the bundled prompt with the current template ([#131](https://github.com/rendobar/cli/issues/131)) ([21b2d07](https://github.com/rendobar/cli/commit/21b2d0756e38696f43c7710e2185ea36ddd2c746))

## [1.12.0](https://github.com/rendobar/cli/compare/v1.11.0...v1.12.0) (2026-08-15)


### Features

* add rb prompt to print the AI integration prompt ([#129](https://github.com/rendobar/cli/issues/129)) ([f50d81f](https://github.com/rendobar/cli/commit/f50d81f3a890b2cff2e4d7f07cdfd3ad8eec8bf4))

## [1.11.0](https://github.com/rendobar/cli/compare/v1.10.1...v1.11.0) (2026-07-31)


### Features

* add rb generate and rb edit for cloud image generation ([#121](https://github.com/rendobar/cli/issues/121)) ([b12a589](https://github.com/rendobar/cli/commit/b12a589cb3704fe9553768fea3fd87864094b493))

## [1.10.1](https://github.com/rendobar/cli/compare/v1.10.0...v1.10.1) (2026-07-31)


### Bug Fixes

* **deps:** bump dependency @rendobar/sdk to v5 ([#119](https://github.com/rendobar/cli/issues/119)) ([70d7fb8](https://github.com/rendobar/cli/commit/70d7fb8f23faa732fec0767f2f66e8e479676f39))

## [1.10.0](https://github.com/rendobar/cli/compare/v1.9.0...v1.10.0) (2026-07-20)


### Features

* anonymous opt-out usage telemetry ([#112](https://github.com/rendobar/cli/issues/112)) ([a119dd0](https://github.com/rendobar/cli/commit/a119dd0f2adb8b4acfabec4a52f74a011fba37f2))

## [1.9.0](https://github.com/rendobar/cli/compare/v1.8.0...v1.9.0) (2026-07-19)


### Features

* readable rb ffprobe metadata output ([#110](https://github.com/rendobar/cli/issues/110)) ([40e147d](https://github.com/rendobar/cli/commit/40e147dc8574ca995b35eb538658e6147c3b1ac9))

## [1.8.0](https://github.com/rendobar/cli/compare/v1.7.0...v1.8.0) (2026-07-19)


### Features

* add rb ffprobe command ([#107](https://github.com/rendobar/cli/issues/107)) ([57461b2](https://github.com/rendobar/cli/commit/57461b20fff9e1f6196f88b7c98d67fa4c7d913d))

## [1.7.0](https://github.com/rendobar/cli/compare/v1.6.0...v1.7.0) (2026-06-28)


### Features

* attribute CLI traffic as client=cli ([#74](https://github.com/rendobar/cli/issues/74)) ([f9058c3](https://github.com/rendobar/cli/commit/f9058c302d8ba03d3b42054e3d58c7bdd59c823d))

## [1.6.0](https://github.com/rendobar/cli/compare/v1.5.0...v1.6.0) (2026-06-22)


### Miscellaneous

* **deps:** bump @rendobar/sdk to ^3.1.0 ([#65](https://github.com/rendobar/cli/issues/65)) ([1f72f7c](https://github.com/rendobar/cli/commit/1f72f7c26dcece60b2c6dfcf37f9754389ec1927))

## [1.5.0](https://github.com/rendobar/cli/compare/v1.4.0...v1.5.0) (2026-06-13)


### Features

* add --compute flag for gpu encoding ([#57](https://github.com/rendobar/cli/issues/57)) ([c6cb3b6](https://github.com/rendobar/cli/commit/c6cb3b6a3ca3f381bd89c3a319a8fe6eb41c2d35))

## [1.4.0](https://github.com/rendobar/cli/compare/v1.3.4...v1.4.0) (2026-06-11)


### Features

* show upload progress and skip re-uploads via checksum dedup ([#53](https://github.com/rendobar/cli/issues/53)) ([43f6bb1](https://github.com/rendobar/cli/commit/43f6bb1b6d9c3105f4d19c8f2a01ebd4b636caed))

## [1.3.4](https://github.com/rendobar/cli/compare/v1.3.3...v1.3.4) (2026-06-10)


### Bug Fixes

* adopt @rendobar/sdk v3 upload API ([#46](https://github.com/rendobar/cli/issues/46))

## [1.3.3](https://github.com/rendobar/cli/compare/v1.3.2...v1.3.3) (2026-06-06)


### Bug Fixes

* prune leftover update artifacts from the bin dir before updating ([#41](https://github.com/rendobar/cli/issues/41)) ([f05252c](https://github.com/rendobar/cli/commit/f05252cd03eb6818b04a5ba2de5b89e5c921cf6e))

## [1.3.2](https://github.com/rendobar/cli/compare/v1.3.1...v1.3.2) (2026-06-06)


### Bug Fixes

* repair rb update on Windows and wire the background update check ([#37](https://github.com/rendobar/cli/issues/37)) ([69f2a73](https://github.com/rendobar/cli/commit/69f2a7316c7cc434662b5014129611ac71141e37))

## [1.3.1](https://github.com/rendobar/cli/compare/v1.3.0...v1.3.1) (2026-06-06)


### Bug Fixes

* **deps:** bump dependency @rendobar/sdk to v2 ([#30](https://github.com/rendobar/cli/issues/30)) ([67f1234](https://github.com/rendobar/cli/commit/67f12349b24aa72bf379ef78c5104225e6a7c312))

## [1.3.0](https://github.com/rendobar/cli/compare/v1.2.0...v1.3.0) (2026-06-06)


### Features

* show served multi-file output and ffmpeg errorDetail ([#35](https://github.com/rendobar/cli/issues/35)) ([59587fe](https://github.com/rendobar/cli/commit/59587fe5b4005c5c126262c20c242d62433c97af))

## [1.2.0](https://github.com/rendobar/cli/compare/v1.1.1...v1.2.0) (2026-06-02)


### Features

* submit ffmpeg job type instead of raw.ffmpeg ([#32](https://github.com/rendobar/cli/issues/32)) ([e65042b](https://github.com/rendobar/cli/commit/e65042be972ec9befb5639c69bca263488109085))

## [1.1.1](https://github.com/rendobar/cli/compare/v1.1.0...v1.1.1) (2026-06-02)


### Bug Fixes

* **deps:** bump dependency citty to ^0.2.0 ([#24](https://github.com/rendobar/cli/issues/24)) ([4f3ecbe](https://github.com/rendobar/cli/commit/4f3ecbe87929b4b40bb5d971c70ca2ee1a8cbbbf))

## [1.1.0](https://github.com/rendobar/cli/compare/v1.0.1...v1.1.0) (2026-05-31)


### Features

* add welcome screen for bare `rb` and `rb --help` ([#15](https://github.com/rendobar/cli/issues/15)) ([a4e3550](https://github.com/rendobar/cli/commit/a4e355017a98251f7f057f024b4001342fa16fcd))


### Bug Fixes

* locate running binary via execPath instead of argv[0] ([#16](https://github.com/rendobar/cli/issues/16)) ([c233e1f](https://github.com/rendobar/cli/commit/c233e1f1a7d354e152be62f8a6046d4d0b6904b5))
* shell-escape ffmpeg argv before joining for API submission ([#14](https://github.com/rendobar/cli/issues/14)) ([761396f](https://github.com/rendobar/cli/commit/761396f88120211daeed258301f4dedd97b9731d))

## [1.0.1](https://github.com/rendobar/cli/compare/v1.0.0...v1.0.1) (2026-04-24)


### Bug Fixes

* use RUNNER_TEMP in install-scripts Windows live-mode path ([#10](https://github.com/rendobar/cli/issues/10)) ([9917b3c](https://github.com/rendobar/cli/commit/9917b3c2a3e5b98ee2a0f3168fba55c99b10e062))

## 1.0.0 (2026-04-24)


### Features

* add install/uninstall scripts + E2E workflow ([#4](https://github.com/rendobar/cli/issues/4)) ([03c49ee](https://github.com/rendobar/cli/commit/03c49ee20764456a15113b3ad09f3ba8aa14050d))
* initial source drop for standalone CLI repo ([9039fa7](https://github.com/rendobar/cli/commit/9039fa7d3d7bfdb1e026323192fa5e66d7eca78d))


### Bug Fixes

* bulletproof watchdog issue bodies and add Claude Code memory ([#3](https://github.com/rendobar/cli/issues/3)) ([2249ded](https://github.com/rendobar/cli/commit/2249ded143c0a6a4082f3495c66aba455fb283af))


### Miscellaneous

* reset release state for clean v1.0.0 under new rules ([#8](https://github.com/rendobar/cli/issues/8)) ([258f949](https://github.com/rendobar/cli/commit/258f9495a7e89def2feb070ff75c00bbe7952a21))

## Changelog

All notable changes to the Rendobar CLI are documented in this file. Generated automatically by [release-please](https://github.com/googleapis/release-please).
