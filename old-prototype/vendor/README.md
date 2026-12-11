# vendor/

Production UMD builds of React, ReactDOM, and Babel Standalone, committed
here directly rather than loaded from a public CDN at runtime - this
sandbox's network policy (and possibly a user's) blocks some CDN hosts, and
self-hosting means the app never depends on one being reachable.

These are exactly the files `npm install` would place under
`node_modules/react/umd/`, `node_modules/react-dom/umd/`, and
`node_modules/@babel/standalone/`, for the versions pinned in
`package.json`'s `devDependencies`. To refresh them after bumping a
version:

```
npm install
cp node_modules/react/umd/react.production.min.js vendor/
cp node_modules/react-dom/umd/react-dom.production.min.js vendor/
cp node_modules/@babel/standalone/babel.min.js vendor/
```

Used by `exercise-runner.html` to run a JSX exercise component (the
"StudyPoint IXL plugin" convention - see `exercises/`) in the browser
without a build step.
