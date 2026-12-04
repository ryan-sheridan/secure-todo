#!/usr/bin/env node

const { getInstance } = require('../src/services/database');
const { hasAdmin, createAdminInteractive } = require('../src/services/bootstrap');

async function main() {
  getInstance();

  if (hasAdmin()) {
    console.log('An admin account already exists.');
    process.exit(0);
  }

  if (!process.stdin.isTTY) {
    console.error('create-admin must be run from an interactive terminal.');
    process.exit(1);
  }

  const created = await createAdminInteractive();
  process.exit(created ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
