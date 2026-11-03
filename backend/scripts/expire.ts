import { createRuntime } from '../src/runtime.js';
const { close, container } = await createRuntime();
try {
  console.log(await container.expiry.run());
} finally {
  await close();
}
