import type { TestCase } from '../helpers/types.js';
import { tests as p1_17 } from './pairs-01-to-17.test.js';
import { tests as p18_34 } from './pairs-18-to-34.test.js';

export const tier3Tests: TestCase[] = [
  ...p1_17,
  ...p18_34,
];
