# logger-in-checker

> Ensure logger functions are called only inside their corresponding checker if statements

## Rule Details

This rule enforces that logger functions must be guarded by their corresponding checker conditions to avoid unnecessary performance costs.

**Key Problem**: Even when logging is disabled, string interpolation and serialization still execute:

```ts
// Bad: String is always constructed, even if logging is disabled
debugLogger(`User ${userId} performed action ${action}`);

// Good: String construction only happens when logging is enabled
if (isDebugEnabled()) {
  debugLogger(`User ${userId} performed action ${action}`);
}
```

Without the guard, your code wastes CPU cycles building log messages that will never be used.

## Rule Options

This rule requires configuration. You must specify an array of logger-checker pairs:

```json
{
  "assemblyscript/logger-in-checker": [
    "error",
    [
      { "loggerName": "debugLogger", "checkerName": "isDebugEnabled" },
      { "loggerName": "traceLogger", "checkerName": "isTraceEnabled" }
    ]
  ]
}
```

Each pair consists of:

- `loggerName`: The name of the logger function that must be guarded
- `checkerName`: The name of the checker function/variable that must be used in the if condition

## Examples

### Incorrect

```ts
// String serialization happens even if logging is disabled
debugLogger(`Debug message: ${expensiveOperation()}`);

// Logger called inside wrong checker
if (wrongChecker()) {
  debugLogger("Debug message");
}

// Logger called outside the checker block
if (isDebugEnabled()) {
  // some code
}
debugLogger(`Expensive ${serialization()}`); // String built even if disabled

// Combined conditions are not supported
if (isDebugEnabled() && otherCondition) {
  debugLogger("Debug message"); // Invalid: checker is in combined condition
}

if (otherCondition || isDebugEnabled()) {
  debugLogger("Debug message"); // Invalid: checker is in combined condition
}

// Comparing checker to non-literal is not supported
if (isDebugEnabled() < someCall()) {
  debugLogger("Debug message"); // Invalid: both sides are function calls
}
```

### Correct

```ts
// String only built when logging is enabled
if (isDebugEnabled()) {
  debugLogger(`Debug message: ${expensiveOperation()}`);
}

// Checker as boolean variable
if (isDebugEnabled) {
  debugLogger("Debug message");
}

// Checker compared to boolean literal
if (isDebugEnabled() === true) {
  debugLogger("Debug message");
}

if (isDebugEnabled() == false) {
  debugLogger("Debug message");
}

// Checker with comparison operators
if (logLevel() > 0) {
  debugLogger("Debug message");
}

if (logLevel() >= 1) {
  debugLogger("Debug message");
}

if (errorCount() < 10) {
  errorLogger("Error occurred");
}

if (warningCount() <= 5) {
  warningLogger("Warning");
}

// Literal on left side also works
if (0 < logLevel()) {
  debugLogger("Debug message");
}

// Nested if statements are fine
if (isDebugEnabled()) {
  if (otherCondition) {
    debugLogger("Debug message");
  }
}
```

## Configuration Example

Here's a complete example of how to configure this rule in your ESLint config:

```javascript
// eslint.config.mjs
import assemblyscript from "assemblyscript-eslint-plugin";

export default [
  {
    plugins: {
      assemblyscript,
    },
    rules: {
      "assemblyscript/logger-in-checker": [
        "error",
        [
          { loggerName: "debugLog", checkerName: "DEBUG_ENABLED" },
          { loggerName: "traceLog", checkerName: "TRACE_ENABLED" },
          { loggerName: "verboseLog", checkerName: "isVerbose" },
        ],
      ],
    },
  },
];
```
