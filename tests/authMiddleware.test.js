const test = require('node:test');
const assert = require('node:assert/strict');
const { setNoCacheHeaders } = require('../middleware/auth');

test('setNoCacheHeaders applies browser cache-busting headers', () => {
    const headers = {};
    const res = {
        setHeader(name, value) {
            headers[name] = value;
        }
    };

    setNoCacheHeaders(res);

    assert.equal(headers['Cache-Control'], 'no-store, no-cache, must-revalidate, private');
    assert.equal(headers.Pragma, 'no-cache');
    assert.equal(headers.Expires, '0');
});
