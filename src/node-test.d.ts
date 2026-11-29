/**
 * Minimal ambient type declarations for Node 24's built-in test runner
 * (`node:test`) and strict assertions (`node:assert/strict`) so `tsc --noEmit`
 * typechecks all test suites with zero external devDependency installs.
 */

declare module 'node:test' {
  export function describe(name: string, fn: () => void | Promise<void>): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export function test(name: string, fn: () => void | Promise<void>): void;
}

declare module 'node:assert/strict' {
  interface StrictAssert {
    ok(value: unknown, message?: string | Error): asserts value;
    equal<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    notEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    deepEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    notDeepEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    throws(fn: () => unknown, message?: string | RegExp | Error): void;
  }

  const assert: StrictAssert;
  export default assert;
}
