import { describe, expect, it } from 'vitest';
import { binarySearchTrace, bubbleTraces, factorialTrace, getExampleTrace, queueTrace, selectionSortTrace, stackTrace, stepTrace } from '../src/data/trace';

const traces = [binarySearchTrace, selectionSortTrace, bubbleTraces.cpp, bubbleTraces.python, factorialTrace, stackTrace, queueTrace, getExampleTrace('Linear Search', 'cpp'), getExampleTrace('Loop sum', 'cpp'), getExampleTrace('Factorial recursion', 'cpp')];

describe('generated traces', () => {
  it('points to source lines and keeps every array index in range', () => {
    for (const trace of traces) {
      const lineCount = trace.source.split('\n').length;
      for (const step of trace.steps) {
        expect(step.line).toBeGreaterThanOrEqual(1);
        expect(step.line).toBeLessThanOrEqual(lineCount);
        const indices = [...(step.compared ?? []), ...(step.swapped ?? []), ...Object.values(step.pointers ?? []), ...(step.found === undefined ? [] : [step.found])];
        for (const index of indices) expect(index).toBeGreaterThanOrEqual(0);
        for (const index of indices) expect(index).toBeLessThan(step.array.length);
      }
    }
  });

  it('returns to the identical step state after moving forward and backward', () => {
    for (const trace of traces) {
      for (let start = 0; start < trace.steps.length; start++) {
        let index = start;
        const forwardCount = Math.min(3, trace.steps.length - 1 - start);
        for (let i = 0; i < forwardCount; i++) index = stepTrace(trace, index, 1);
        for (let i = 0; i < forwardCount; i++) index = stepTrace(trace, index, -1);
        expect(trace.steps[index]).toEqual(trace.steps[start]);
      }
    }
  });

  it('finds 19 at index 5 in the expected middle checks', () => {
    const checks = binarySearchTrace.steps.filter(step => step.predict);
    expect(checks.map(step => step.variables.mid)).toEqual([3, 5]);
    expect(checks.map(step => step.predict?.answer)).toEqual([0, 1]);
    expect(binarySearchTrace.steps.at(-1)?.found).toBe(5);
    expect(binarySearchTrace.steps.at(-1)?.output).toBe('5\n');
  });

  it('sorts the required array in four passes with ten comparisons', () => {
    const passSteps = selectionSortTrace.steps.filter(step => step.swapped);
    expect(passSteps.map(step => ({ minIdx: step.variables.minIdx, array: step.array }))).toEqual([
      { minIdx: 4, array: [11, 25, 12, 22, 64] },
      { minIdx: 2, array: [11, 12, 25, 22, 64] },
      { minIdx: 3, array: [11, 12, 22, 25, 64] },
      { minIdx: 3, array: [11, 12, 22, 25, 64] },
    ]);
    expect(selectionSortTrace.steps.at(-1)?.variables.comparisons).toBe(10);
    expect(selectionSortTrace.steps.at(-1)?.array).toEqual([11, 12, 22, 25, 64]);
  });

it('records factorial returns with a maximum call depth of four', () => {
    const returned = factorialTrace.steps.flatMap(step => step.callStack ?? []).filter(frame => frame.returned !== undefined).map(frame => frame.returned);
    expect(returned).toEqual([1, 2, 6, 24]);
    expect(Math.max(...factorialTrace.steps.map(step => step.callStack?.length ?? 0))).toBe(4);
    expect(factorialTrace.steps.at(-1)?.output).toBe('24\n');
    expect(factorialTrace.steps.find(step => step.predict)?.predict).toEqual({ question: 'What does factorial(2) return?', options: ['1', '2', '6'], answer: 1 });
    expect(factorialTrace.steps.every(step => step.array.length === 0)).toBe(true);
  });

  it('traces five stack and queue actions with LIFO and FIFO results', () => {
    expect(stackTrace.steps).toHaveLength(5);
    expect(stackTrace.steps.map(step => step.collection?.values)).toEqual([[], [4], [4, 7], [4], []]);
    expect(stackTrace.steps.at(-1)?.output).toBe('4\n');
    expect(queueTrace.steps).toHaveLength(5);
    expect(queueTrace.steps.map(step => step.collection?.values)).toEqual([[], [4], [4, 7], [7], []]);
    expect(queueTrace.steps.at(-1)?.output).toBe('7\n');
  });
});



