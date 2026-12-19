# Bugs Found & Fixed

| Bug | Cause | Fix |
|Registering returned an HTML ReferenceError: err is not defined|Error-handler code referenced err outside the function scope where it's defined, so the handler itself crashed and Express fell back to its default HTML page|Rewrote the handler so all checks sit inside errorHandler(err, ...); verified with JSON error responses|

|Register returned an HTML ReferenceError: err is not defined|Error-handler checks referenced err outside the function that defines it, so the handler itself crashed|Rewrote the handler with all checks inside errorHandler(err, ...); verified JSON error responses|

|All DB-backed tests failed with "Missing required sub-document 'driver'"|MongoDB Node driver 7.6+ fails its connection handshake inside Jest (known driver issue, not an app bug)|Passed runtimeAdapters: { os: require('os') } in the test DB connection|

# Known Limitations
- "Status changes aren't atomic: two simultaneous status updates on one application could race (low risk for a single-user tool)."
- "Search uses a case-insensitive regex, which doesn't use an index; a text index would scale better."
- Tokens can't be revoked before they expire, and there's no refresh-token flow
- No email verification or account lockout after repeated failures
- "The JWT is stored in localStorage, which is readable by any script on the page, so an XSS bug would expose it. httpOnly cookies are safer but need CSRF protection; I chose localStorage for simplicity and mitigated it by validating all input on the server."
-