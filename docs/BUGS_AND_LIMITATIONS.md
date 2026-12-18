# Bugs Found & Fixed

| Bug | Cause | Fix |
|Registering returned an HTML ReferenceError: err is not defined|Error-handler code referenced err outside the function scope where it's defined, so the handler itself crashed and Express fell back to its default HTML page|Rewrote the handler so all checks sit inside errorHandler(err, ...); verified with JSON error responses|

|Register returned an HTML ReferenceError: err is not defined|Error-handler checks referenced err outside the function that defines it, so the handler itself crashed|Rewrote the handler with all checks inside errorHandler(err, ...); verified JSON error responses|

|All DB-backed tests failed with "Missing required sub-document 'driver'"|MongoDB Node driver 7.6+ fails its connection handshake inside Jest (known driver issue, not an app bug)|Passed runtimeAdapters: { os: require('os') } in the test DB connection|

# Known Limitations

-