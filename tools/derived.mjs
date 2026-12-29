// Files made from the published archive, shared by the local viewer and static build.
import { stages } from '../valparaiso/stages.mjs';

const generators = new Map([['valparaiso', stages]]);
export const derived = page => generators.get(page)?.();
