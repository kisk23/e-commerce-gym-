const { spawnSync } = require("node:child_process")

const [testType, ...jestArgs] = process.argv.slice(2)

if (!testType) {
  console.error("Usage: node scripts/run-tests.js <test-type> [...jestArgs]")
  process.exit(1)
}

const existingNodeOptions = process.env.NODE_OPTIONS || ""
const nodeOptions = existingNodeOptions.includes("--experimental-vm-modules")
  ? existingNodeOptions
  : [existingNodeOptions, "--experimental-vm-modules"].filter(Boolean).join(" ")

const jestBin = require.resolve("jest/bin/jest")
const result = spawnSync(process.execPath, [jestBin, ...jestArgs], {
  stdio: "inherit",
  env: {
    ...process.env,
    TEST_TYPE: testType,
    NODE_OPTIONS: nodeOptions,
  },
})

if (result.error) {
  console.error(result.error)
  process.exit(1)
}

process.exit(result.status ?? 1)
