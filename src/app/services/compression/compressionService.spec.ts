import { TestBed } from '@angular/core/testing';
import * as pako from 'pako';
import { firstValueFrom } from 'rxjs';
import { CompressionService } from './compressionService';

describe('CompressionService', () => {
    let service: CompressionService;

    beforeEach(() => {
        service = TestBed.inject(CompressionService);
    });

    it('decodes gzip and already decompressed UTF-8 data', () => {
        const text = '{"name":"Épée"}';
        const compressed = pako.gzip(text);
        const plain = new TextEncoder().encode(text);
        expect(service.decompressGzip(compressed.buffer as ArrayBuffer)).toBe(text);
        expect(service.decompressGzip(plain.buffer as ArrayBuffer)).toBe(text);
    });

    it('fetches and parses a gzipped JSON resource', async () => {
        const bytes = pako.gzip('{"items":[1,2]}');
        const fetchSpy = vi.spyOn(window, 'fetch').mockResolvedValue(new Response(bytes));
        const result = await firstValueFrom(service.decompressGzipJson<{
            items: number[];
        }>('/test.json'));
        expect(fetchSpy).toHaveBeenCalledWith('/test.json');
        expect(result).toEqual({ items: [1, 2] });
    });

    it('propagates invalid gzip data rather than treating it as valid JSON', () => {
        vi.spyOn(console, 'error').mockReturnValue(undefined);
        expect(() => service.decompressGzip(new Uint8Array([0x1f, 0x8b, 0]).buffer)).toThrow();
        expect(console.error).toHaveBeenCalled();
    });
});
