export type CallFrame = { fn: string; args: Record<string, number>; returned?: number };
export type Step = { index: number; line: number; variables: Record<string, number | number[] | string>; array: number[]; compared?: [number, number]; swapped?: [number, number]; sortedFrom?: number; output?: string; explanation: string; predict?: { question: string; options: string[]; answer: number }; pointers?: Record<string, number>; activeRange?: [number, number]; found?: number; callStack?: CallFrame[]; collection?: { kind: 'stack' | 'queue'; values: number[]; action: string; returned?: number } };
export type ExecutionTrace = { id: string; title: string; language: 'cpp' | 'python'; source: string; steps: Step[] };
const initial = [5, 2, 8, 1, 4];
function makeBubbleTrace(language: 'cpp' | 'python'): ExecutionTrace {
  const source = language === 'cpp'
    ? `#include <iostream>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n  int arr[] = {5, 2, 8, 1, 4};\n  int n = 5;\n  bool swapped;\n  for (int i = 0; i < n - 1; i++) {\n    swapped = false;\n    for (int j = 0; j < n - i - 1; j++) {\n      if (arr[j] > arr[j + 1]) {\n        swap(arr[j], arr[j + 1]);\n        swapped = true;\n      }\n    }\n    if (!swapped) break;\n  }\n  cout << "Sorted: ";\n  for (int k = 0; k < n; k++) cout << arr[k] << (k + 1 == n ? "" : " ");\n}`
    : `arr = [5, 2, 8, 1, 4]\nn = len(arr)\nfor i in range(n - 1):\n    swapped = False\n    for j in range(n - i - 1):\n        if arr[j] > arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\n            swapped = True\n    if not swapped:\n        break\nprint("Sorted:", *arr)`;
  const steps: Step[] = [{ index: 0, line: language === 'cpp' ? 6 : 1, variables: { i: '—', j: '—', swapped: '—', array: initial }, array: initial, output: '', explanation: 'Here is our starting array. Bubble Sort compares neighbors and moves the larger value toward the end.' }];
  let a = [...initial]; let count = 0; const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      const pair: [number, number] = [j, j + 1];
      const left = a[j]; const right = a[j + 1]; const willSwap = left > right;
      steps.push({ index: ++count, line: language === 'cpp' ? 12 : 6, variables: { i, j, swapped: String(swapped), array: [...a] }, array: [...a], compared: pair, pointers: { j, 'j+1': j + 1 }, sortedFrom: n - i, explanation: `${left} and ${right} are neighbors. ${willSwap ? `${left} is greater than ${right}, so they need to swap.` : `${left} is not greater than ${right}, so they stay in place.`}`, predict: { question: `arr[${j}] = ${left} and arr[${j + 1}] = ${right}. Will they swap?`, options: ['Yes', 'No'], answer: willSwap ? 0 : 1 } });
      if (willSwap) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; swapped = true; steps.push({ index: ++count, line: language === 'cpp' ? 13 : 7, variables: { i, j, swapped: String(swapped), array: [...a] }, array: [...a], swapped: pair, pointers: { j, 'j+1': j + 1 }, sortedFrom: n - i, explanation: `Swap complete: ${left} and ${right} changed places. The larger value keeps bubbling right.` }); }
    }
    steps.push({ index: ++count, line: language === 'cpp' ? 17 : 9, variables: { i, j: '—', swapped: String(swapped), array: [...a] }, array: [...a], sortedFrom: n - i - 1, explanation: `${a[n - i - 1]} is now in its final position. ${swapped ? 'Another pass is needed.' : 'No swaps happened, so the early-exit condition stops the sort.'}` });
    if (!swapped) break;
  }
  steps.push({ index: ++count, line: language === 'cpp' ? 20 : 11, variables: { i: n - 1, j: '—', swapped: String(false), array: [...a] }, array: [...a], sortedFrom: 0, output: `Sorted: ${a.join(' ')}\n`, explanation: `All values are in ascending order. The output is ${a.join(' ')}.` });
  return { id: `bubble-${language}`, title: 'Bubble Sort', language, source, steps };
}
export const bubbleTraces = { cpp: makeBubbleTrace('cpp'), python: makeBubbleTrace('python') };
export const exampleGroups = { Sorting: ['Bubble Sort', 'Selection Sort'], Searching: ['Linear Search', 'Binary Search'], Recursion: ['Factorial recursion'], 'Stack & Queue': ['Stack operations', 'Queue operations'], Other: ['Loop sum'] };
export const examples = Object.values(exampleGroups).flat();
const binarySource = `#include <iostream>
using namespace std;
int main() {
  int arr[] = {2, 4, 7, 11, 15, 19, 22, 31};
  int target = 19;
  int lo = 0, hi = 7;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (arr[mid] == target) {
      cout << mid;
      return 0;
    }
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  cout << -1;
}`;
const selectionSource = `#include <iostream>
using namespace std;
int main() {
  int arr[] = {64, 25, 12, 22, 11};
  int n = 5;
  for (int i = 0; i < n - 1; i++) {
    int minIdx = i;
    for (int j = i + 1; j < n; j++) {
      if (arr[j] < arr[minIdx]) minIdx = j;
    }
    swap(arr[i], arr[minIdx]);
  }
  cout << "Sorted";
}`;
function makeBinarySearchTrace(): ExecutionTrace {
  const array = [2, 4, 7, 11, 15, 19, 22, 31], target = 19;
  const steps: Step[] = [{ index: 0, line: 6, variables: { lo: 0, hi: 7, target }, array, activeRange: [0, 7], pointers: { lo: 0, hi: 7 }, explanation: 'Search the full sorted range for 19.' }];
  let lo = 0, hi = array.length - 1, index = 0;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2), value = array[mid];
    const less = value < target;
      steps.push({ index: ++index, line: value === target ? 9 : 13, variables: { lo, mid, hi, target }, array: [...array], activeRange: [lo, hi], pointers: { lo, mid, hi }, compared: [mid, mid], found: value === target ? mid : undefined, explanation: `Check the middle value ${value}. Is arr[mid] < target? ${less ? 'Yes' : 'No'}.`, predict: { question: 'Is arr[mid] < target?', options: ['Yes', 'No'], answer: less ? 0 : 1 } });
    if (value === target) {
      steps.push({ index: ++index, line: 10, variables: { lo, mid, hi, target, result: mid }, array: [...array], activeRange: [lo, hi], pointers: { lo, mid, hi }, found: mid, output: `${mid}\n`, explanation: `The target 19 is at index ${mid}.` });
      break;
    }
    if (less) lo = mid + 1; else hi = mid - 1;
    steps.push({ index: ++index, line: less ? 13 : 14, variables: { lo, mid, hi, target }, array: [...array], activeRange: [lo, hi], pointers: { lo, mid, hi }, explanation: `Keep only the range from ${lo} to ${hi}.` });
  }
  return { id: 'binary-search', title: 'Binary Search', language: 'cpp', source: binarySource, steps };
}
function makeSelectionSortTrace(): ExecutionTrace {
  const array = [64, 25, 12, 22, 11], a = [...array], steps: Step[] = [{ index: 0, line: 5, variables: { i: '—', j: '—', minIdx: '—' }, array: [...a], sortedFrom: 0, explanation: 'Start with the unsorted array and find the smallest remaining value.' }];
  let index = 0, comparisons = 0;
  for (let i = 0; i < a.length - 1; i++) {
    let minIdx = i;
    for (let j = i + 1; j < a.length; j++) {
      const isSmaller = a[j] < a[minIdx]; comparisons++;
      steps.push({ index: ++index, line: 9, variables: { i, j, minIdx }, array: [...a], compared: [j, minIdx], pointers: { i, j, minIdx }, sortedFrom: i, explanation: `Compare ${a[j]} with the current minimum ${a[minIdx]}. Is arr[j] < arr[minIdx]? ${isSmaller ? 'Yes' : 'No'}.`, predict: { question: 'Is arr[j] < arr[minIdx]?', options: ['Yes', 'No'], answer: isSmaller ? 0 : 1 } });
      if (isSmaller) { minIdx = j; steps.push({ index: ++index, line: 9, variables: { i, j, minIdx }, array: [...a], compared: [j, minIdx], pointers: { i, j, minIdx }, sortedFrom: i, explanation: `${a[j]} is the new minimum for this pass.` }); }
    }
    [a[i], a[minIdx]] = [a[minIdx], a[i]];
    steps.push({ index: ++index, line: 12, variables: { i, j: a.length, minIdx }, array: [...a], swapped: [i, minIdx], pointers: { i, minIdx }, sortedFrom: i + 1, explanation: `Pass ${i}: minimum was at index ${minIdx}.` });
  }
  steps.push({ index: ++index, line: 14, variables: { comparisons }, array: [...a], sortedFrom: a.length, output: `[${a.join(', ')}]\n`, explanation: `The array is sorted after ${comparisons} comparisons.` });
  return { id: 'selection-sort', title: 'Selection Sort', language: 'cpp', source: selectionSource, steps };
}
export const binarySearchTrace = makeBinarySearchTrace();
export const selectionSortTrace = makeSelectionSortTrace();
export function stepTrace(trace: ExecutionTrace, index: number, delta: -1 | 1): number {
  return Math.max(0, Math.min(trace.steps.length - 1, index + delta));
}
const linearSource: Record<'cpp' | 'python', string> = {
  cpp: 'int arr[] = {4, 7, 2, 9};\nint target = 2;\nfor (int i = 0; i < 4; i++) {\n  if (arr[i] == target) {\n    cout << i;\n    break;\n  }\n}',
  python: 'arr = [4, 7, 2, 9]\ntarget = 2\nfor i in range(len(arr)):\n    if arr[i] == target:\n        print(i)\n        break',
};
const sumSource: Record<'cpp' | 'python', string> = {
  cpp: 'int total = 0;\nfor (int i = 1; i <= 4; i++) {\n  total += i;\n}\ncout << total;',
  python: 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)',
};
const factorialSource: Record<'cpp' | 'python', string> = {
  cpp: 'int factorial(int n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}\ncout << factorial(4);',
  python: 'def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\nprint(factorial(4))',
};
function makeFactorialTrace(): ExecutionTrace {
  const source = factorialSource.cpp;
  const steps: Step[] = [];
  let index = 0;
  const stack: { fn: string; args: Record<string, number>; returned?: number }[] = [];
  const record = (line: number, explanation: string, extra: Partial<Step> = {}) => steps.push({ index: index++, line, variables: { n: stack[stack.length - 1]?.args.n ?? 4, depth: stack.length }, array: [], callStack: stack.map(frame => ({ ...frame })), explanation, ...extra });
  const factorial = (n: number): number => {
    stack.push({ fn: 'factorial', args: { n } });
    record(1, `Call factorial(${n}).`);
    if (n <= 1) {
      stack[stack.length - 1].returned = 1;
      record(2, 'The base case returns 1.');
      stack.pop();
      return 1;
    }
    record(3, `factorial(${n}) waits for factorial(${n - 1}).`);
    const child = factorial(n - 1);
    if (n === 2) record(3, 'Predict the value returned by factorial(2).', { predict: { question: 'What does factorial(2) return?', options: ['1', '2', '6'], answer: 1 } });
    const result = n * child;
    stack[stack.length - 1].returned = result;
    record(3, `factorial(${n}) returns ${n} × ${child} = ${result}.`, n === 4 ? { output: `${result}\n` } : {});
    stack.pop();
    return result;
  };
  factorial(4);
  return { id: 'factorial', title: 'Factorial recursion', language: 'cpp', source, steps };
}
export const factorialTrace = makeFactorialTrace();
function makeStackTrace(): ExecutionTrace {
  const source = `#include <iostream>
#include <vector>
using namespace std;
int main() {
  vector<int> stack;
  stack.push_back(4);
  stack.push_back(7);
  int value = stack.back();
  stack.pop_back();
  value = stack.back();
  stack.pop_back();
  cout << value;
}`;
  const values: number[] = [];
  const actions: Array<{ line: number; action: string; returned?: number }> = [
    { line: 5, action: 'Start with an empty stack.' },
    { line: 6, action: 'Push 4 onto the stack.' },
    { line: 7, action: 'Push 7 onto the top of the stack.' },
    { line: 9, action: 'Pop the top value, 7.', returned: 7 },
    { line: 11, action: 'Pop the remaining value, 4.', returned: 4 },
  ];
  const steps = actions.map((item, index): Step => {
    if (index === 1) values.push(4);
    if (index === 2) values.push(7);
    if (index === 3 || index === 4) values.pop();
    return { index, line: item.line, variables: item.returned === undefined ? {} : { value: item.returned }, array: [], collection: { kind: 'stack', values: [...values], action: item.action, returned: item.returned }, ...(index === 4 ? { output: '4\n' } : {}), explanation: item.action };
  });
  return { id: 'stack-operations', title: 'Stack operations', language: 'cpp', source, steps };
}
function makeQueueTrace(): ExecutionTrace {
  const source = `#include <iostream>
#include <queue>
using namespace std;
int main() {
  queue<int> values;
  values.push(4);
  values.push(7);
  int value = values.front();
  values.pop();
  value = values.front();
  values.pop();
  cout << value;
}`;
  const values: number[] = [];
  const actions: Array<{ line: number; action: string; returned?: number }> = [
    { line: 5, action: 'Start with an empty queue.' },
    { line: 6, action: 'Enqueue 4 at the back of the queue.' },
    { line: 7, action: 'Enqueue 7 behind 4.' },
    { line: 9, action: 'Dequeue the front value, 4.', returned: 4 },
    { line: 11, action: 'Dequeue the remaining value, 7.', returned: 7 },
  ];
  const steps = actions.map((item, index): Step => {
    if (index === 1) values.push(4);
    if (index === 2) values.push(7);
    if (index === 3 || index === 4) values.shift();
    return { index, line: item.line, variables: item.returned === undefined ? {} : { value: item.returned }, array: [], collection: { kind: 'queue', values: [...values], action: item.action, returned: item.returned }, ...(index === 4 ? { output: '7\n' } : {}), explanation: item.action };
  });
  return { id: 'queue-operations', title: 'Queue operations', language: 'cpp', source, steps };
}
export const stackTrace = makeStackTrace();
export const queueTrace = makeQueueTrace();
export function getExampleTrace(title: string, language: 'cpp' | 'python'): ExecutionTrace {
  if (title === 'Bubble Sort') return bubbleTraces[language];
  if (title === 'Binary Search') return { ...binarySearchTrace, language };
  if (title === 'Selection Sort') return { ...selectionSortTrace, language };
  if (title === 'Stack operations') return stackTrace;
  if (title === 'Queue operations') return queueTrace;
  if (title === 'Linear Search') return { id: 'linear-search', title, language, source: linearSource[language], steps: [
    { index: 0, line: 1, variables: { i: '—', target: 2, array: [4, 7, 2, 9] }, array: [4, 7, 2, 9], explanation: 'We are looking for 2. Linear Search checks each item from left to right.' },
    { index: 1, line: 4, variables: { i: 0, target: 2, current: 4 }, array: [4, 7, 2, 9], compared: [0, 0], explanation: 'The first value is 4. It is not the target, so move to the next index.' },
    { index: 2, line: 4, variables: { i: 1, target: 2, current: 7 }, array: [4, 7, 2, 9], compared: [1, 1], explanation: '7 is not 2. Linear Search keeps checking one value at a time.' },
    { index: 3, line: 4, variables: { i: 2, target: 2, current: 2 }, array: [4, 7, 2, 9], compared: [2, 2], explanation: 'We found 2 at index 2. The search can stop here.', predict: { question: 'Is this the target?', options: ['Yes, stop here', 'No, keep searching'], answer: 0 } },
    { index: 4, line: 5, variables: { i: 2, target: 2, result: 2 }, array: [4, 7, 2, 9], output: '2\n', explanation: 'The target is at index 2. Remember, array indexes start from 0.' },
  ] };
  if (title === 'Loop sum') return { id: 'loop-sum', title, language, source: sumSource[language], steps: [
    { index: 0, line: 1, variables: { i: '—', total: 0 }, array: [], explanation: 'We start with a total of 0. The loop will add each number from 1 through 4.' },
    ...[1, 2, 3, 4].map((i, index) => ({ index: index + 1, line: 3, variables: { i, total: i * (i + 1) / 2 }, array: [], explanation: `Pass ${i}: add ${i} to the running total. It is now ${i * (i + 1) / 2}.`, predict: { question: `After adding ${i}, what is the total?`, options: [String(i * (i + 1) / 2), String(i + 1)], answer: 0 } })),
    { index: 5, line: 5, variables: { i: 5, total: 10 }, array: [], output: '10\n', explanation: 'The loop is done. Adding 1 + 2 + 3 + 4 gives a total of 10.' },
  ] };
  return factorialTrace;
}
