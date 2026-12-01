# Daily Brief operator preview

The site root opens Daily Brief by default. The separate operator route remains available at `/home-operator-2026-10-29/discover-prototype-v2.html?skipAuth=1&period=morning&homeState=returning`. Existing prototype destinations remain in the sidebar.

This page bundles the operator dashboard overlay on the current V2 shell. The HTML, CSS, JS and JSX/model sources are copied from the reviewed `home-operator-2026-10-29` workspace. The only publication edit is the HTML base path, which points static asset requests at this repository root. This is a browser-local prototype: no real outreach is sent.

`index.html` and root `discover-prototype-v2.html` add only the operator `integration.html` adapter and asset links to the previous release shell. The previous shell content is otherwise unchanged.
