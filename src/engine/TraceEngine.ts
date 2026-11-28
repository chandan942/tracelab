import { getExampleTrace, type ExecutionTrace } from '../data/trace';

export interface TraceEngine {
  getTrace(example: string, language: 'cpp' | 'python'): ExecutionTrace;
}

/** Static v1 adapter. Studio reads only the trace contract from this engine. */
export const staticTraceEngine: TraceEngine = {
  getTrace: (example, language) => getExampleTrace(example, language),
};
