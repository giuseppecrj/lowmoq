import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

rmSync(".next/types/validator.ts", { force: true });

const steps = ["typecheck", "lint", "validate", "test", "build"];
const env = { ...process.env };
delete env.DATABASE_URL;

for (const step of steps) {
  console.log(`\nverify: ${step}`);
  const result = spawnSync("npm", ["run", step], { stdio: "inherit", env });
  if (result.status !== 0) {
    console.error(`verify: ${step} failed`);
    process.exit(result.status ?? 1);
  }
}

console.log("\nverify: ok");
