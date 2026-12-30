// Spreads the generation of the models over the processor: each model is computed in its own worker thread,
// which runs the same script as the main one.
import { availableParallelism } from 'node:os';
import { isMainThread, Worker, workerData } from 'node:worker_threads';

/** Runs the script for one model. */
function runWorker(script, id) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(script), { workerData: id });
    worker.on('error', reject);
    worker.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${id} failed`))));
  });
}

/**
 * Returns the models that this thread must generate: its own one in a worker. The main thread returns none,
 * once a worker has generated each model named in the command line, or all of them.
 */
export async function modelsToGenerate(script, ids) {
  if (!isMainThread) {
    return [workerData];
  }
  const named = process.argv.slice(2);
  const unknown = named.filter((id) => !ids.includes(id));
  if (unknown.length > 0) {
    throw new Error(`Unknown model: ${unknown.join(', ')}. Choose among: ${ids.join(', ')}`);
  }
  const queue = named.length > 0 ? [...named] : [...ids];
  const takeNext = async () => {
    while (queue.length > 0) {
      await runWorker(script, queue.shift());
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, takeNext));
  return [];
}
