import type { TestCase } from '../helpers/types.js';
import { tests as t1_05 } from './f01-f05.test.js';
import { tests as t6_10 } from './f06-f10.test.js';
import { tests as t11_15 } from './f11-f15.test.js';
import { tests as t16_20 } from './f16-f20.test.js';
import { tests as t21_25 } from './f21-f25.test.js';
import { tests as t26_30 } from './f26-f30.test.js';
import { tests as t31_34 } from './f31-f34.test.js';

export const tier1Tests: TestCase[] = [
  ...t1_05,
  ...t6_10,
  ...t11_15,
  ...t16_20,
  ...t21_25,
  ...t26_30,
  ...t31_34,
];
