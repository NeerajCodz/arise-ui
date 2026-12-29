# Private tokens source package

`src/semantic.json` owns the existing semantic color data (moved unchanged from
`src/ui/config/semantic.json`). The app's ColorProvider keeps using
`generateSemanticCssVariables` and `toHslColor` through the existing tokens
entry; its behavior and the other app configuration files are unchanged.
Source consumers should use that entry rather than the old private JSON path.
There is no second copy of the token data to synchronize.

This is an internal source boundary, not a built or published npm package.
