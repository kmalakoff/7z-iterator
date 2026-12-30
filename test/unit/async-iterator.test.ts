import SevenZipIterator, { type Entry, type ExtractOptions } from '7z-iterator';
import assert from 'assert';
import { safeRm } from 'fs-remove-compat';
import mkdirp from 'mkdirp-classic';
import path from 'path';
import Pinkie from 'pinkie-promise';
import { DATA_DIR, TARGET } from '../lib/constants.ts';
import validateFiles from '../lib/validate-files.ts';

async function extract(iterator: SevenZipIterator, dest: string, options: ExtractOptions): Promise<void> {
  for await (const entry of iterator as AsyncIterable<Entry>) {
    await entry.create(dest, options);
  }
}

describe('asyncIterator', () => {
  if (typeof Symbol === 'undefined' || !Symbol.asyncIterator) return;
  (() => {
    // patch and restore promise
    if (typeof global === 'undefined') return;
    const globalPromise = global.Promise;
    before(() => {
      global.Promise = Pinkie;
    });
    after(() => {
      global.Promise = globalPromise;
    });
  })();

  beforeEach((callback) => {
    // Clean only the target directory, not the entire .tmp (preserve downloaded fixtures cache)
    safeRm(TARGET, () => {
      mkdirp(TARGET, callback);
    });
  });

  afterEach((callback) => {
    safeRm(TARGET, callback);
  });

  describe('happy path', () => {
    it('extract - no strip', async () => {
      const options = { now: new Date() };
      await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, options);
      await validateFiles(options);
    });

    it('extract - strip 1', async () => {
      const options = { now: new Date(), strip: 1 };
      await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, options);
      await validateFiles(options);
    });

    it('extract multiple times', async () => {
      const options = { now: new Date(), strip: 1 };
      await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, options);
      await validateFiles(options);
      try {
        await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, options);
        assert.ok(false);
      } catch (err) {
        assert.ok(err);
      }
      await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, { force: true, ...options });
      await validateFiles(options);
    });
  });

  describe('unhappy path', () => {
    it('should fail with too large strip', async () => {
      const options = { now: new Date(), strip: 2 };
      try {
        await extract(new SevenZipIterator(path.join(DATA_DIR, 'copy.7z')), TARGET, options);
        assert.ok(false);
      } catch (err) {
        assert.ok(!!err);
      }
    });
  });
});
