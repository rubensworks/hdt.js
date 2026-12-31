# Changelog
All notable changes to this project will be documented in this file.

<a name="v0.2.0"></a>
## [v0.2.0](https://github.com/rubensworks/hdt.js/compare/v0.1.1...v0.2.0) - 2026-12-31

### Changed
* [Collect terms and triples of worker threads in shared memory (#37)](https://github.com/rubensworks/hdt.js/commit/f35444829b4e2f2428a4d2842e1fc288abed5a3a)
* [Share page cache between local documents (#39)](https://github.com/rubensworks/hdt.js/commit/24a347ec77f3a959cbce2d879b325a2c33dd95c8)
* [Optimize scans by decoding terms in a single pass (#38)](https://github.com/rubensworks/hdt.js/commit/4bf5fa3cae40880110df949ce298f8bbed9b4b70)
* [Reduce peak memory usage by storing term strings as UTF-8 bytes in buffers (#36)](https://github.com/rubensworks/hdt.js/commit/f4e6ffb6a51bfc0f521bf55678afb20a35086639)
* [First sort triples by subject, and then sort triples per subject (#33)](https://github.com/rubensworks/hdt.js/commit/4758922074a0d4033e226071eea1b540f5bd4af4)
* [Reduce HDT files by writing object ids with the bits of the largest object id (#35)](https://github.com/rubensworks/hdt.js/commit/1b000315785c3ac68db04bb84cfe1679782fa634)
* [Touch and pin pages in consecutive ranges only once (#34)](https://github.com/rubensworks/hdt.js/commit/7930fe5b178ad123d4aa1e5bc9dbf8b00ade164a)
* [Cap the young generation of create workers (#32)](https://github.com/rubensworks/hdt.js/commit/79cfb89e750a682944d95bfe3e7e4ffed8f37a2b)
* [Default creation threads to the CPU limit when inside of a container (#31)](https://github.com/rubensworks/hdt.js/commit/18b05d132bcb90d75ec057ff2bb6b8dbc3c62aa2)
* [Optionally skip invalid index, ranks and counts files with a warning (#28)](https://github.com/rubensworks/hdt.js/commit/b7b0780c3174f437580738df925642efad92d5a9)
* [Read compressed files and standard input in parallel threads (#30)](https://github.com/rubensworks/hdt.js/commit/e4e9c1cf713fff03f5644822a9e87d2b37d275ac)

### Fixed
* [Skip synchronizing dataset directories on Windows (#40)](https://github.com/rubensworks/hdt.js/commit/967c96ed17ba548d8ee525c88b3613c8da357841)

<a name="v0.1.1"></a>
## [v0.1.1](https://github.com/rubensworks/hdt.js/compare/v0.1.0...v0.1.1) - 2026-12-29

### Fixed
* [Fix chunks of inputs being kept in memory during generation (#29)](https://github.com/rubensworks/hdt.js/commit/bba4c1d9b7e5cc32a4315e86678c77b595961ed8)
* [Handle auxiliary HDT files at URLs with a query string (#27)](https://github.com/rubensworks/hdt.js/commit/cf529ebf7a0423c253f13a095505f51c4b07d411)

<a name="v0.1.0"></a>
## [v0.1.0](https://github.com/rubensworks/hdt.js/compare/v0.0.0...v0.1.0) - 2026-12-28

Add general optimizations and counts file.

<a name="v0.0.0"></a>
## [v0.0.0] - 2026-12-28

Initial prerelease.
