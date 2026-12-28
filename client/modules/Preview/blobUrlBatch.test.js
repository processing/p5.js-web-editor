import { createBlobUrlBatch } from './blobUrlBatch';

describe('createBlobUrlBatch', () => {
  it('returns every URL added since the last takeAll', () => {
    const batch = createBlobUrlBatch();
    batch.add('blob:one');
    batch.add('blob:two');

    expect(batch.takeAll()).toEqual(['blob:one', 'blob:two']);
    expect(batch.takeAll()).toEqual([]);
  });

  it('keeps URLs added after a takeAll for the next batch', () => {
    const batch = createBlobUrlBatch();
    batch.add('blob:old');
    batch.takeAll();
    batch.add('blob:new');

    expect(batch.takeAll()).toEqual(['blob:new']);
  });
});
