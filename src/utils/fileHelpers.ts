export const downloadFileFromBlob = (data: BlobPart, filename: string) => {
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};

const FILE_ICONS: Record<string, string> = {
    pdf: 'vi-file-type-pdf',
    xls: 'vi-file-type-excel2',
    xlsx: 'vi-file-type-excel2',
    doc: 'vi-file-type-doc',
    docx: 'vi-file-type-doc',
};

/**
 * The icon name for a file extension.
 *
 * Shared rather than duplicated: the table cell and the mobile list row show
 * the same file, and two copies of this map drift the moment a format is added
 * to one of them.
 */
export const fileIcon = (extension: string | null | undefined): string =>
    FILE_ICONS[(extension ?? '').toLowerCase()] ?? 'file';
