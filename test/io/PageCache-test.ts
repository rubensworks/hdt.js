import type { IPage } from '../../lib/io/PageCache';
import { clearCache, PageCache, PinSet } from '../../lib/io/PageCache';

function page(size: number): IPage {
  return { bytes: new Uint8Array(size), words: new Uint32Array(size / 4), size, pins: 0, evict: jest.fn() };
}

describe('PageCache', () => {
  it('evicts least recently used unpinned pages', () => {
    const cache = new PageCache(16);
    const pages = [ page(8), page(8), page(8), page(8) ];
    for (const p of pages) {
      cache.add(p);
    }
    expect(cache.size).toBe(32);
    cache.touch(pages[0]);
    const pins = new PinSet();
    pins.pin(pages[1]);
    cache.evict();
    expect(cache.size).toBe(16);
    expect(pages[0].evict).not.toHaveBeenCalled();
    expect(pages[1].evict).not.toHaveBeenCalled();
    expect(pages[2].evict).toHaveBeenCalledTimes(1);
    expect(pages[3].evict).toHaveBeenCalledTimes(1);
    cache.touch(pages[2]);
    pins.release();
    expect(pages[1].pins).toBe(0);
  });

  it('does nothing within budget', () => {
    const cache = new PageCache(16);
    const p = page(8);
    cache.add(p);
    cache.evict();
    expect(p.evict).not.toHaveBeenCalled();
  });

  it('uses smaller pages for large regions', () => {
    const cache = new PageCache(1_000, { length: 500, pageSize: 64 });
    expect(cache.pageSizeFor(500, 256)).toBe(256);
    expect(cache.pageSizeFor(501, 256)).toBe(64);
    expect(cache.pageSizeFor(501, 32)).toBe(32);
    expect(new PageCache(1_000).pageSizeFor(10_000, 256)).toBe(256);
  });

  it('shares pages and budget with caches that share them', () => {
    const root = new PageCache(16);
    const first = root.share();
    const second = root.share({ length: 500, pageSize: 64 });
    expect(first.maxBytes).toBe(16);
    expect(first.largeRegions).toBeUndefined();
    expect(second.largeRegions).toEqual({ length: 500, pageSize: 64 });
    const pages = [ page(8), page(8), page(8) ];
    first.add(pages[0]);
    second.add(pages[1]);
    first.touch(pages[0]);
    second.add(pages[2]);
    expect(root.size).toBe(24);
    first.evict();
    // The least recently used page was added by the other cache
    expect(pages[1].evict).toHaveBeenCalledTimes(1);
    expect(pages[0].evict).not.toHaveBeenCalled();
    expect(second.size).toBe(16);
  });

  it('clears only its own unpinned pages', () => {
    const root = new PageCache(100);
    const first = root.share();
    const second = root.share();
    const pages = [ page(8), page(8), page(8) ];
    first.add(pages[0]);
    first.add(pages[1]);
    second.add(pages[2]);
    new PinSet().pin(pages[1]);
    clearCache(first);
    expect(pages[0].evict).toHaveBeenCalledTimes(1);
    expect(pages[1].evict).not.toHaveBeenCalled();
    expect(pages[2].evict).not.toHaveBeenCalled();
    expect(root.size).toBe(16);
    second.clear();
    expect(root.size).toBe(8);
  });

  it('stays over budget if all pages are pinned', () => {
    const cache = new PageCache(4);
    const p = page(8);
    cache.add(p);
    new PinSet().pin(p);
    cache.evict();
    expect(cache.size).toBe(8);
  });
});

describe('PinSet', () => {
  it('pins pages once per set, while other sets pin them too', () => {
    const p = page(8);
    const first = new PinSet();
    const second = new PinSet();
    first.pin(p);
    first.pin(p);
    expect(p.pins).toBe(1);
    second.pin(p);
    second.pin(p);
    expect(p.pins).toBe(2);
    // The page was pinned by another set in between, so this set does not know that it pins it
    first.pin(p);
    expect(p.pins).toBe(3);
    second.release();
    expect(p.pins).toBe(2);
    first.pin(p);
    expect(p.pins).toBe(2);
    first.release();
    expect(p.pins).toBe(0);
    expect(p.pinnedBy).toBeUndefined();
    first.pin(p);
    expect(p.pins).toBe(1);
    first.release();
    expect(p.pins).toBe(0);
  });
});
