import { AST_NODE_TYPES, TSESTree } from "@typescript-eslint/utils";
import createRule from "../utils/createRule.js";

/**
 * Rule: Ensure logger functions are called only inside their corresponding checker if statements.
 */

type LoggerCheckerPair = {
  loggerName: string;
  checkerName: string;
};

type Options = [LoggerCheckerPair[]];

/**
 * Check if an expression is the checker function or identifier
 */
function containsCheckerCall(
  node: TSESTree.Expression,
  checkerName: string
): boolean {
  // Direct call: checkerName()
  if (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.Identifier &&
    node.callee.name === checkerName
  ) {
    return true;
  }

  // Just the identifier: if(checkerName)
  if (node.type === AST_NODE_TYPES.Identifier && node.name === checkerName) {
    return true;
  }

  // Binary expressions: checkerName() === true, checkerName() > 0, etc.
  if (node.type === AST_NODE_TYPES.BinaryExpression) {
    const leftIsLiteral = node.left.type === AST_NODE_TYPES.Literal;
    const rightIsLiteral = node.right.type === AST_NODE_TYPES.Literal;

    // Left is checker, right is literal
    if (
      rightIsLiteral &&
      node.left.type !== AST_NODE_TYPES.PrivateIdentifier &&
      containsCheckerCall(node.left, checkerName)
    ) {
      return true;
    }

    // Right is checker, left is literal
    if (leftIsLiteral && containsCheckerCall(node.right, checkerName)) {
      return true;
    }
  }

  return false;
}

/**
 * Check if a node is inside an if statement with the required checker function call
 */
function isInsideCheckerIf(node: TSESTree.Node, checkerName: string): boolean {
  let current: TSESTree.Node | undefined = node;

  while (current) {
    // Check if we're inside an if statement with the checker function
    if (
      current.type === AST_NODE_TYPES.IfStatement &&
      containsCheckerCall(current.test, checkerName)
    ) {
      return true;
    }

    current = current.parent;
  }

  return false;
}

export default createRule<Options, "loggerNotInChecker">({
  name: "logger-in-checker",
  meta: {
    type: "problem",
    docs: {
      description:
        "Ensure logger functions are called only inside their corresponding checker if statements",
    },
    messages: {
      loggerNotInChecker:
        "Logger function '{{loggerName}}' must be called inside an if({{checkerName}}) statement",
    },
    schema: [
      {
        type: "array",
        items: {
          type: "object",
          properties: {
            loggerName: {
              type: "string",
            },
            checkerName: {
              type: "string",
            },
          },
          required: ["loggerName", "checkerName"],
          additionalProperties: false,
        },
      },
    ],
  },
  defaultOptions: [[]],
  create(context) {
    const [pairs] = context.options;

    if (!pairs || pairs.length === 0) {
      return {};
    }

    // Create a map for quick lookup
    const loggerToChecker = new Map<string, string>();
    for (const pair of pairs) {
      loggerToChecker.set(pair.loggerName, pair.checkerName);
    }

    return {
      CallExpression(node) {
        // Check if this is a call to one of the logger functions
        if (node.callee.type === AST_NODE_TYPES.Identifier) {
          const functionName = node.callee.name;
          const requiredChecker = loggerToChecker.get(functionName);

          if (requiredChecker && !isInsideCheckerIf(node, requiredChecker)) {
            context.report({
              node,
              messageId: "loggerNotInChecker",
              data: {
                loggerName: functionName,
                checkerName: requiredChecker,
              },
            });
          }
        }
      },
    };
  },
});
