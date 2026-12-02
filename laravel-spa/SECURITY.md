# Security Policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.x     | Yes       |

## Reporting a vulnerability

Please email `security@laravel-spa.dev` instead of opening a public issue. You can
expect an acknowledgement within 48 hours and a coordinated disclosure once a fix is
ready.

## Threat model notes

Laravel SPA does not bypass any Laravel security primitive:

- Fragment responses are produced by your existing middleware stack, so authentication,
  authorization, CSRF, signed URLs and rate limiting all still apply.
- Extracted HTML is sent back to the browser that requested it. There is no
  server-to-server rendering and no shared fragment cache by default.
- The runtime never injects untrusted HTML: it assigns server-rendered markup to the
  root element, exactly like a normal page load.
- Inline configuration is JSON-encoded with `JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS |
  JSON_HEX_QUOT`, and a CSP nonce can be attached to every injected tag.
- Cross-origin links, downloads, non-HTML responses and redirects always result in a
  full page load.
