import { light } from './sky.js';

self.onmessage = e => {
  const results = e.data.map(light);
  self.postMessage(
    results,
    results.map(a => a.buffer),
  );
};
