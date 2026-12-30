# Smoke test for every page

Opens every `practice/*.html` on an iPhone 13 screen in 4 profiles (anon, admin, teacher, student) with a fake backend
(supabase is answered by made-up data, every other outside address is blocked) and reports uncaught errors,
console errors, local 404/500 files, blank pages and sideways overflow.

Run (from the repo root; Playwright must be installed globally, do not run `playwright install`):

    NODE_PATH=$(npm root -g) node practice/tools/smoke-pages.js            # all pages
    NODE_PATH=$(npm root -g) node practice/tools/smoke-pages.js results kudos   # only pages whose name contains these words
    SMOKE_DEBUG=1 ...   # also prints text length and which rpc functions each page called

It serves `practice/` itself on a free port from 8201 and stops it at the end. Exit code 1 = an uncaught error or a blank page.
Fake data lives at the top of `smoke-pages.js` (`MOCK`); when a new rpc function is added to the database, add a line there.
