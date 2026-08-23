import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadFileFromBlob, fileIcon } from '@/utils/fileHelpers';

// jsdom ships no object-URL implementation, so the helper cannot run without these.
const createObjectURL = vi.fn(() => 'blob:mock-url');
const revokeObjectURL = vi.fn();

/** jsdom's Blob has no `.text()`, so read it the way a browser used to. */
const readBlob = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });

describe('downloadFileFromBlob', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('downloads under the requested filename', () => {
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this);
    });

    downloadFileFromBlob('some,csv,content', 'movimientos-agosto.csv');

    expect(clicked).toHaveLength(1);
    expect(clicked[0].getAttribute('download')).toBe('movimientos-agosto.csv');
    expect(clicked[0].href).toContain('blob:mock-url');
  });

  it('wraps the raw payload in a blob before handing it to the browser', async () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadFileFromBlob('%PDF-1.4', 'estado.pdf');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    // Asserting the CONTENT, not just the type: a mutant that dropped the payload
    // and produced an empty blob passed every check until this line existed.
    expect(await readBlob(blob)).toBe('%PDF-1.4');
  });

  it('leaves no anchor behind in the document', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadFileFromBlob('x', 'a.csv');

    expect(document.querySelectorAll('a')).toHaveLength(0);
  });

  it('revokes the object URL so repeated downloads do not leak memory', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadFileFromBlob('x', 'a.csv');
    downloadFileFromBlob('y', 'b.csv');

    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });
});

describe('fileIcon', () => {
  it.each([
    ['pdf', 'vi-file-type-pdf'],
    ['xls', 'vi-file-type-excel2'],
    ['xlsx', 'vi-file-type-excel2'],
    ['doc', 'vi-file-type-doc'],
    ['docx', 'vi-file-type-doc']
  ])('maps %s', (extension, expected) => {
    expect(fileIcon(extension)).toBe(expected);
  });

  it('ignores the case the API happens to use', () => {
    expect(fileIcon('PDF')).toBe('vi-file-type-pdf');
  });

  it('falls back to a generic icon instead of throwing on a missing extension', () => {
    // The old `switch` called `.toLocaleLowerCase()` straight on the value, so
    // a null extension threw inside a render.
    expect(fileIcon(null)).toBe('file');
    expect(fileIcon(undefined)).toBe('file');
    expect(fileIcon('csv')).toBe('file');
  });
});
