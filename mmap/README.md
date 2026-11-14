# hdt-js-mmap

Memory-mapping of local files for [hdt-js](https://github.com/rubensworks/hdt.js) in Node.js, as a native addon.
If this package is installed next to `hdt-js`, `HdtDocument.fromFile` maps files instead of reading them,
as described in the [README of hdt-js](https://github.com/rubensworks/hdt.js#memory-mapping).

Installing compiles the addon via [node-gyp](https://github.com/nodejs/node-gyp), which needs a C++ compiler.
The addon uses the V8 API, so that V8 does not count mapped files as allocated memory and collect garbage because of them,
which makes it specific to the version of Node.js that it was built for: it must be rebuilt after upgrading Node.js.
Windows is not supported, since files can not be deleted while they are mapped,
and neither are runtimes with a V8 sandbox, such as Electron.
