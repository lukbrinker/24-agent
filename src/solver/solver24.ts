import { add, createRational, div, equals, mul, type Rational, sub } from './rational.js';

export type Op = '+' | '-' | '*' | '/';

export type Step = {
  leftIndex: number;
  rightIndex: number;
  op: Op;
  result: Rational;
};

export type Plan = {
  steps: Step[];
};

export type ExprNode =
  | { kind: 'leaf'; index: number }
  | { kind: 'op'; op: Op; left: ExprNode; right: ExprNode };

const operations: ReadonlyArray<{
  op: Op;
  fn: (a: Rational, b: Rational) => Rational;
}> = [
  { op: '+', fn: add },
  { op: '-', fn: sub },
  { op: '*', fn: mul },
  { op: '/', fn: div },
];

const TARGET = createRational(24, 1);

export const solve24 = (nums: ReadonlyArray<number>): Plan | null => {
  if (nums.length !== 4) {
    throw new Error('Expected exactly four numbers');
  }
  const values = nums.map((n) => createRational(n, 1));
  const indices = [0, 1, 2, 3];
  const nodes: ExprNode[] = indices.map((i) => ({ kind: 'leaf', index: i }));
  const tree = searchTree(values, indices, nodes);
  if (!tree) return null;
  return planFromTree(nums, tree);
};

const searchTree = (
  values: Rational[],
  indices: number[],
  nodes: ExprNode[],
): ExprNode | null => {
  if (values.length === 1) {
    if (equals(values[0]!, TARGET)) {
      return nodes[0]!;
    }
    return null;
  }

  for (let i = 0; i < values.length; i += 1) {
    for (let j = 0; j < values.length; j += 1) {
      if (i === j) continue;
      const a = values[i]!;
      const b = values[j]!;
      const bj = indices[j]!;
      const leftNode = nodes[i]!;
      const rightNode = nodes[j]!;
      for (const { op, fn } of operations) {
        if (op === '/' && b.numerator === 0) continue;
        try {
          const res = fn(a, b);
          const nextValues: Rational[] = [];
          const nextIndices: number[] = [];
          const nextNodes: ExprNode[] = [];
          for (let k = 0; k < values.length; k += 1) {
            if (k === i || k === j) continue;
            nextValues.push(values[k]!);
            nextIndices.push(indices[k]!);
            nextNodes.push(nodes[k]!);
          }
          nextValues.push(res);
          nextIndices.push(bj);
          nextNodes.push({ kind: 'op', op, left: leftNode, right: rightNode });
          const tree = searchTree(nextValues, nextIndices, nextNodes);
          if (tree) return tree;
        } catch {
          // invalid op (e.g., divide by zero)
        }
      }
    }
  }
  return null;
};

export const formatPlanToInfix = (nums: number[], plan: Plan): string => {
  // Build expression text assuming each step replaces right index with (left op right)
  const exprs: Map<number, string> = new Map(nums.map((n, idx) => [idx, `${n}`] as const));
  for (const step of plan.steps) {
    const left = exprs.get(step.leftIndex);
    const right = exprs.get(step.rightIndex);
    if (left === undefined || right === undefined) {
      throw new Error('Invalid plan indices');
    }
    const combined = `(${left} ${step.op} ${right})`;
    exprs.delete(step.leftIndex);
    exprs.set(step.rightIndex, combined);
  }
  const last = [...exprs.values()];
  return last.length === 1 ? last[0]! : `(${last.join(' ')})`;
};

const representativeIndex = (node: ExprNode): number =>
  node.kind === 'leaf' ? node.index : representativeIndex(node.right);

const evaluateNode = (node: ExprNode, nums: ReadonlyArray<number>): Rational => {
  if (node.kind === 'leaf') return createRational(nums[node.index]!, 1);
  const left = evaluateNode(node.left, nums);
  const right = evaluateNode(node.right, nums);
  switch (node.op) {
    case '+':
      return add(left, right);
    case '-':
      return sub(left, right);
    case '*':
      return mul(left, right);
    case '/':
      return div(left, right);
  }
};

export const planFromTree = (nums: ReadonlyArray<number>, node: ExprNode): Plan => {
  const steps: Step[] = [];
  const traverse = (n: ExprNode): void => {
    if (n.kind === 'leaf') return;
    traverse(n.left);
    traverse(n.right);
    const leftIdx = representativeIndex(n.left);
    const rightIdx = representativeIndex(n.right);
    const result = evaluateNode(n, nums);
    steps.push({ leftIndex: leftIdx, rightIndex: rightIdx, op: n.op, result });
  };
  traverse(node);
  return { steps };
};
