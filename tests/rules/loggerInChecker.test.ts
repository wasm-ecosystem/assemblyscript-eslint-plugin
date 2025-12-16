import { createRuleTester } from "../utils/testUtils.js";
import { describe, it } from "mocha";
import loggerInChecker from "../../plugins/rules/loggerInChecker.js";

describe("Rule: loggerInChecker", () => {
  const ruleTester = createRuleTester();

  it("validates all test cases for loggerInChecker rule", () => {
    ruleTester.run("logger-in-checker", loggerInChecker, {
      valid: [
        // Logger called inside the correct checker if statement
        {
          code: `
if (someChecker()) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Logger called with checker as boolean (no parens)
        {
          code: `
if (someChecker) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Logger called inside nested blocks within checker if
        {
          code: `
if (someChecker()) {
  {
    someLogger("message");
  }
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Multiple logger-checker pairs
        {
          code: `
if (debugChecker()) {
  debugLogger("debug message");
}
if (errorChecker()) {
  errorLogger("error message");
}`,
          options: [
            [
              { loggerName: "debugLogger", checkerName: "debugChecker" },
              { loggerName: "errorLogger", checkerName: "errorChecker" },
            ],
          ],
        },

        // Unrelated function calls are allowed
        {
          code: `
someOtherFunction();
anotherFunction();`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Logger not in config can be called anywhere
        {
          code: `
unconfiguredLogger("message");`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Empty configuration
        {
          code: `
someLogger("message");`,
          options: [[]],
        },

        // Nested if statements
        {
          code: `
if (someChecker()) {
  if (additionalCondition) {
    someLogger("message");
  }
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker in binary expression with ===
        {
          code: `
if (someChecker() === true) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker in binary expression with ==
        {
          code: `
if (someChecker() == true) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker compared to false
        {
          code: `
if (someChecker() === false) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker with greater than comparison
        {
          code: `
if (someChecker() > 0) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker with greater than or equal comparison
        {
          code: `
if (someChecker() >= 1) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker with less than comparison
        {
          code: `
if (someChecker() < 10) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Checker with less than or equal comparison
        {
          code: `
if (someChecker() <= 5) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },

        // Literal on left side
        {
          code: `
if (0 < someChecker()) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
        },
      ],

      invalid: [
        // Logger called without checker
        {
          code: `someLogger("message");`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
              data: {
                loggerName: "someLogger",
                checkerName: "someChecker",
              },
            },
          ],
        },

        // Logger called inside wrong checker
        {
          code: `
if (wrongChecker()) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Logger called outside checker if
        {
          code: `
if (someChecker()) {
  // correct usage
}
someLogger("message"); // wrong - outside if`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Multiple violations
        {
          code: `
someLogger("message1");
if (someChecker()) {
  someLogger("message2"); // OK
}
someLogger("message3");`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
              line: 2,
            },
            {
              messageId: "loggerNotInChecker",
              line: 6,
            },
          ],
        },

        // Logger in unrelated if statement
        {
          code: `
if (unrelatedCondition) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Logger in for loop
        {
          code: `
for (let i = 0; i < 10; i++) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Logger in function body
        {
          code: `
function test() {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Multiple logger-checker pairs, one violation
        {
          code: `
if (debugChecker()) {
  debugLogger("debug"); // OK
}
errorLogger("error"); // Wrong - not in errorChecker`,
          options: [
            [
              { loggerName: "debugLogger", checkerName: "debugChecker" },
              { loggerName: "errorLogger", checkerName: "errorChecker" },
            ],
          ],
          errors: [
            {
              messageId: "loggerNotInChecker",
              data: {
                loggerName: "errorLogger",
                checkerName: "errorChecker",
              },
            },
          ],
        },

        // Combined conditions are not supported - AND expression
        {
          code: `
if (someChecker() && otherCondition) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Combined conditions are not supported - OR expression
        {
          code: `
if (otherCondition || someChecker()) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Negated checker is not supported
        {
          code: `
if (!someChecker()) {
  // don't log
} else {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },

        // Binary expression must with literal on one side
        {
          code: `
if (someChecker() < someCall()) {
  someLogger("message");
}`,
          options: [[{ loggerName: "someLogger", checkerName: "someChecker" }]],
          errors: [
            {
              messageId: "loggerNotInChecker",
            },
          ],
        },
      ],
    });
  });
});
