import type { TestCase } from '../helpers/types.js';
import { tests as s1_8 } from './scenarios-01-to-08.test.js';
import { tests as s9_17 } from './scenarios-09-to-17.test.js';

export const tier4Tests: TestCase[] = [
  ...s1_8,
  ...s9_17,
];
