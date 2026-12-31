'use strict';

const expiresAt = '2027-01-09T18:00:00.000Z';
function available(now=Date.now()) { return now<Date.parse(expiresAt); }
module.exports = {expiresAt,available};
