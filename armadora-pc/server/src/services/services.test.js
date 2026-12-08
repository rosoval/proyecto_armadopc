const test = require('node:test');
const assert = require('node:assert/strict');
const {
  BuildValidationError,
  createUserBuild,
} = require('./buildService');
const { getAvailableCategories } = require('./catalogService');

test('createUserBuild rejects a processor and motherboard with different sockets', async () => {
  let createCalled = false;
  const prisma = {
    product: {
      findMany: async () => [
        { id: 1, name: 'AMD Ryzen 5', price: 200, socket: 'AM5', category: { name: 'Procesador' } },
        { id: 2, name: 'Motherboard LGA', price: 150, socket: 'LGA1700', category: { name: 'Placa madre' } },
      ],
    },
    pcBuild: {
      create: async () => {
        createCalled = true;
      },
    },
  };

  await assert.rejects(
    createUserBuild(prisma, 7, {
      name: 'PC',
      items: [{ productId: 1, quantity: 1 }, { productId: 2, quantity: 1 }],
    }),
    (error) => error instanceof BuildValidationError
      && error.message === 'El procesador y la placa madre deben tener el mismo socket.',
  );
  assert.equal(createCalled, false);
});

test('createUserBuild uses database prices and associates the saved build with its owner', async () => {
  let createArgs;
  const prisma = {
    product: {
      findMany: async () => [
        { id: 1, name: 'AMD Ryzen 5', price: 200, socket: 'AM5', category: { name: 'Procesador' } },
        { id: 2, name: 'RAM DDR5', price: 80, ramType: 'DDR5', category: { name: 'RAM' } },
      ],
    },
    pcBuild: {
      create: async (args) => {
        createArgs = args;
        return { id: 22 };
      },
    },
  };

  const build = await createUserBuild(prisma, 7, {
    name: '  PC AMD  ',
    platform: 'amd',
    items: [{ productId: 1, quantity: 1 }, { productId: 2, quantity: 2 }],
  });

  assert.deepEqual(build, { id: 22 });
  assert.equal(createArgs.data.name, 'PC AMD');
  assert.equal(createArgs.data.userId, 7);
  assert.equal(createArgs.data.totalPrice, 360);
  assert.equal(createArgs.data.platform, 'amd');
  assert.deepEqual(createArgs.data.items.create, [
    { productId: 1, quantity: 1 },
    { productId: 2, quantity: 2 },
  ]);
});

test('getAvailableCategories removes DDR3 products and processors without a matching board', async () => {
  const prisma = {
    category: {
      findMany: async () => [
        {
          name: 'Procesador',
          products: [
            { id: 1, name: 'Intel LGA1700', socket: 'LGA1700' },
            { id: 2, name: 'AMD AM4', socket: 'AM4' },
          ],
        },
        {
          name: 'Placa madre',
          products: [{ id: 3, name: 'Board Intel', socket: 'LGA1700' }],
        },
        {
          name: 'Memoria RAM',
          products: [
            { id: 4, name: 'DDR3 8GB', ramType: 'DDR3' },
            { id: 5, name: 'DDR4 16GB', ramType: 'DDR4' },
          ],
        },
      ],
    },
  };

  const categories = await getAvailableCategories(prisma);

  assert.deepEqual(categories[0].products.map((product) => product.id), [1]);
  assert.deepEqual(categories[2].products.map((product) => product.id), [5]);
});
