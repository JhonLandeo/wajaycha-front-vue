import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { nextTick } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { withSetup } from '../helpers/withSetup';
import ImportRepository from '@/repositories/ImportRepository';
import { downloadFileFromBlob } from '@/utils/fileHelpers';
import { useImports } from '@/composables/useImports';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/ImportRepository', () => ({
  default: {
    index: vi.fn(),
    getBank: vi.fn(),
    getService: vi.fn(),
    store: vi.fn(),
    storeYape: vi.fn(),
    download: vi.fn()
  }
}));

vi.mock('@/utils/fileHelpers', () => ({
  downloadFileFromBlob: vi.fn()
}));

const indexMock = ImportRepository.index as Mock;
const getBankMock = ImportRepository.getBank as Mock;
const getServiceMock = ImportRepository.getService as Mock;
const storeMock = ImportRepository.store as Mock;
const storeYapeMock = ImportRepository.storeYape as Mock;
const downloadMock = ImportRepository.download as Mock;
const downloadFromBlobMock = downloadFileFromBlob as Mock;

const fileInputEvent = (file: File) =>
  ({ target: { files: [file] } }) as unknown as Event;

const statement = () => new File(['%PDF-'], 'estado-cuenta.pdf', { type: 'application/pdf' });

describe('useImports', () => {
  let onRefreshTable: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    onRefreshTable = vi.fn();
    indexMock.mockResolvedValue({ data: { data: [], total: 0 } });
    getBankMock.mockResolvedValue({ data: [] });
    getServiceMock.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes the banks offered by the API', async () => {
    const banks = [{ id: 'bcp', name: 'BCP' }];
    getBankMock.mockResolvedValue({ data: banks });

    const [imports] = withSetup(() => useImports(onRefreshTable));
    await imports.getBank();

    expect(imports.financial.value).toEqual(banks);
  });

  it('exposes the services offered by the API', async () => {
    const services = [{ id: 'yape', name: 'Yape' }];
    getServiceMock.mockResolvedValue({ data: services });

    const [imports] = withSetup(() => useImports(onRefreshTable));
    await imports.getService();

    expect(imports.services.value).toEqual(services);
  });

  it('paginates the import history through the repository', async () => {
    const [imports] = withSetup(() => useImports(onRefreshTable));

    await imports.myProvider({ per_page: 20, page: 4 });

    expect(indexMock).toHaveBeenCalledWith({ per_page: 20, page: 4 });
  });

  it('refuses to upload a PDF when no bank and no file were chosen', async () => {
    const [imports] = withSetup(() => useImports(onRefreshTable));

    await imports.onPdfSubmit();
    await flushPromises();

    expect(storeMock).not.toHaveBeenCalled();
    expect(imports.pdfErrors.value.financialSelected).toBe('El banco es obligatorio');
  });

  it('refuses to upload a PDF when the bank is chosen but the file is missing', async () => {
    const [imports] = withSetup(() => useImports(onRefreshTable));
    imports.financialSelected.value = 'bcp';
    await nextTick();

    await imports.onPdfSubmit();
    await flushPromises();

    expect(storeMock).not.toHaveBeenCalled();
  });

  it('uploads the statement with its bank and password, then closes and reloads', async () => {
    storeMock.mockResolvedValue({});

    const [imports] = withSetup(() => useImports(onRefreshTable));
    imports.openModal();
    imports.financialSelected.value = 'bcp';
    imports.pdfPassword.value = 'secreto';
    imports.handlePdfFileChange(fileInputEvent(statement()));
    await nextTick();

    await imports.onPdfSubmit();
    await flushPromises();

    expect(storeMock).toHaveBeenCalledTimes(1);
    const sent = storeMock.mock.calls[0][0] as FormData;
    expect(sent.get('financial')).toBe('bcp');
    expect(sent.get('password')).toBe('secreto');
    expect((sent.get('file') as File).name).toBe('estado-cuenta.pdf');

    expect(imports.modal.value).toBe(false);
    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });

  it('sends an empty password when the statement is not protected', async () => {
    storeMock.mockResolvedValue({});

    const [imports] = withSetup(() => useImports(onRefreshTable));
    imports.financialSelected.value = 'bbva';
    imports.handlePdfFileChange(fileInputEvent(statement()));
    await nextTick();

    await imports.onPdfSubmit();
    await flushPromises();

    expect((storeMock.mock.calls[0][0] as FormData).get('password')).toBe('');
  });

  it('keeps the modal open so the user can retry when the upload fails', async () => {
    storeMock.mockRejectedValue(new Error('unreadable pdf'));

    const [imports] = withSetup(() => useImports(onRefreshTable));
    imports.openModal();
    imports.financialSelected.value = 'bcp';
    imports.handlePdfFileChange(fileInputEvent(statement()));
    await nextTick();

    await imports.onPdfSubmit();
    await flushPromises();

    expect(toast.error).toHaveBeenCalledWith('Error en la importacion');
    expect(imports.modal.value).toBe(true);
    expect(onRefreshTable).not.toHaveBeenCalled();
  });

  it('refuses to upload a Yape export with no file', async () => {
    const [imports] = withSetup(() => useImports(onRefreshTable));

    await imports.onYapeSubmit();
    await flushPromises();

    expect(storeYapeMock).not.toHaveBeenCalled();
    expect(imports.yapeErrors.value.file).toBe('El archivo es obligatorio');
  });

  it('uploads the Yape export, then closes and reloads', async () => {
    storeYapeMock.mockResolvedValue({});
    const yapeFile = new File(['a,b'], 'yape.csv', { type: 'text/csv' });

    const [imports] = withSetup(() => useImports(onRefreshTable));
    imports.openModalYape();
    imports.handleYapeFileChange(fileInputEvent(yapeFile));
    await nextTick();

    await imports.onYapeSubmit();
    await flushPromises();

    expect((storeYapeMock.mock.calls[0][0] as FormData).get('file')).toBeInstanceOf(File);
    expect(imports.modalYape.value).toBe(false);
    expect(onRefreshTable).toHaveBeenCalledTimes(1);
  });

  it('hands the downloaded blob to the browser under the original name', async () => {
    const blob = new Blob(['%PDF-']);
    downloadMock.mockResolvedValue({ data: blob });

    const [imports] = withSetup(() => useImports(onRefreshTable));
    await imports.downloadFile(3, 'estado-cuenta.pdf');

    expect(downloadMock).toHaveBeenCalledWith(3);
    expect(downloadFromBlobMock).toHaveBeenCalledWith(blob, 'estado-cuenta.pdf');
  });

  it('reports a failed download instead of writing an empty file', async () => {
    downloadMock.mockRejectedValue(new Error('410'));

    const [imports] = withSetup(() => useImports(onRefreshTable));
    await imports.downloadFile(3, 'estado-cuenta.pdf');

    expect(downloadFromBlobMock).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Error al descargar archivo');
  });
});
