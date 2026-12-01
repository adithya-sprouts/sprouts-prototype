# Connector brand assets

Collected 2026-10-11 for the authorized S-04 connector UI revision. `logo-map.json` maps all 31 third-party connector IDs from `connectors.js` to local assets. Webhooks, Sprouts API, and Sprouts MCP are intentionally excluded; they use Sprouts Central/product icons.

`provenance.json` records the exact download URL, discovery page, source type, format dimensions/viewBox, byte size, and SHA-256 for every file. Most assets come directly from the brand's public website or press kit. Salesforce, Slack, and Outlook use the SVGL repository; Make uses Simple Icons with its official brand color. Dynamics 365 comes directly from Microsoft's official icon pack. Brand ownership remains with each provider.

## Display guidance and verification

- All 31 assets parsed successfully. Raster assets were decoded; SVGs were checked for script and foreignObject content. No logos were generated, redrawn, cropped, or recolored.
- Actual raster and SVG artwork was reviewed on contact sheets. Circleback uses its official square app mark, not its wide wordmark; Attio uses its official vector logomark. Google Sheets, Gmail, Calendar, Dynamics 365, and Outlook use product-specific artwork.
- Preserve aspect ratio using `object-fit: contain`. Do not recolor or invert brand images. A neutral light logo surface supports the dark/black marks in either application theme.
- Zoho CRM's supplied official asset includes the CRM wordmark (viewBox 138.9 × 44); reserve wider horizontal space for this mark rather than squeezing it into a 24px square. All other mapped assets are icon-like.
- Airtable is a 48px official favicon: sharp for a 24px display at 2×. The other downloaded raster assets are at least 192px. Zapier's official ICO contains a 192px image and is browser-compatible.
- Several providers have updated their branding. These files reflect the assets served by their official websites on the retrieval date, including the current Circleback, Clay, Google app, Gong, and Salesloft artwork.
- Connector definitions are the authority for logos. Persisted connection state should not override these paths with a stale logo value from localStorage.

No connector code, styles, or user data were changed by this asset task.
