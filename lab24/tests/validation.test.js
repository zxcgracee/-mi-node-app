const test = require('node:test');
const assert = require('node:assert');
const { userSchema, querySchema } = require('../middleware/common');

test('valid user passes Joi validation', () => {
  const { error } = userSchema.validate({ name: 'Иван', email: 'ivan@example.com', group_name: '401', age: 20, course: 2 });
  assert.strictEqual(error, undefined);
});
test('invalid group_name fails Joi validation', () => {
  const { error } = userSchema.validate({ name: 'Иван', email: 'ivan@example.com', group_name: 'BAD', age: 20 });
  assert.ok(error);
});
test('page=0 fails query validation', () => {
  const { error } = querySchema.validate({ page: 0 });
  assert.ok(error);
});

