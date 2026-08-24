import { ref, type Ref } from "vue";
import { useForm, useField } from 'vee-validate';
import * as yup from 'yup';
import ImportRepository from "@/repositories/ImportRepository";
import { downloadFileFromBlob } from "@/utils/fileHelpers";
import { useToast } from "vue-toastification";

export interface IFinancial {
    id: string;
    name: string;
}

export interface IService {
    id: string;
    name: string;
}

export function useImports(onRefreshTable: () => void) {
    const toast = useToast();
    
    const modal = ref(false);
    const modalYape = ref(false);
    const financial: Ref<IFinancial[]> = ref([]);
    const services: Ref<IService[]> = ref([]);

    // --- FORMS & VALIDATIONS ---
    const pdfSchema = yup.object({
        financialSelected: yup.string().required('El banco es obligatorio'),
        file: yup.mixed().required('El archivo es obligatorio'),
        password: yup.string().optional(),
    });

    /** Lo que el formulario de PDF maneja. Sin esto `values.file` era `null` a secas. */
    interface IPdfForm {
        financialSelected: string;
        file: File | null;
        password: string;
    }

    const pdfForm = useForm<IPdfForm>({
        validationSchema: pdfSchema,
        initialValues: {
            financialSelected: '',
            file: null,
            password: '',
        }
    });

    const { value: financialSelected } = useField<string>('financialSelected', undefined, { form: pdfForm });
    const { value: pdfFile } = useField<File | null>('file', undefined, { form: pdfForm });
    const { value: pdfPassword } = useField<string>('password', undefined, { form: pdfForm });
    const pdfErrors = pdfForm.errors;

    const yapeSchema = yup.object({
        file: yup.mixed().required('El archivo es obligatorio'),
    });

    const yapeForm = useForm<{ file: File | null }>({
        validationSchema: yapeSchema,
        initialValues: {
            file: null,
        }
    });

    const { value: yapeFile } = useField<File | null>('file', undefined, { form: yapeForm });
    const yapeErrors = yapeForm.errors;

    // --- ACTIONS ---
    const myProvider = async (ctx = { per_page: 10, page: 1 }) => {
        const params = {
            per_page: ctx.per_page,
            page: ctx.page,
        };
        const { data } = await ImportRepository.index(params);
        return data;
    };

    const getBank = async () => {
        const { data } = await ImportRepository.getBank();
        financial.value = data;
    };

    const getService = async () => {
        const { data } = await ImportRepository.getService();
        services.value = data;
    };

    const openModal = () => {
        pdfForm.resetForm();
        modal.value = true;
    };

    const openModalYape = () => {
        yapeForm.resetForm();
        modalYape.value = true;
    };

    const handlePdfFileChange = (event: Event) => {
        const target = event.target as HTMLInputElement;
        const files = target.files;
        if (files && files.length > 0) {
            pdfFile.value = files[0];
        }
    };

    const handleYapeFileChange = (event: Event) => {
        const target = event.target as HTMLInputElement;
        const files = target.files;
        if (files && files.length > 0) {
            yapeFile.value = files[0];
        }
    };

    const onPdfSubmit = pdfForm.handleSubmit(async (values) => {
        const form = new FormData();
        if (values.file instanceof File) {
            form.append('file', values.file);
            form.append('password', values.password || '');
            form.append('financial', values.financialSelected);

            try {
                await ImportRepository.store(form);
                toast.success("Importacion exitosa", { timeout: 2000 });
                modal.value = false;
                onRefreshTable();
            } catch {
                toast.error("Error en la importacion");
            }
        }
    });

    const onYapeSubmit = yapeForm.handleSubmit(async (values) => {
        const form = new FormData();
        if (values.file instanceof File) {
            form.append('file', values.file);
            try {
                await ImportRepository.storeYape(form);
                toast.success("Importacion exitosa", { timeout: 2000 });
                modalYape.value = false;
                onRefreshTable();
            } catch {
                toast.error("Error en la importacion");
            }
        }
    });

    const downloadFile = async (id: number, name: string) => {
        try {
            const response = await ImportRepository.download(id);
            downloadFileFromBlob(response.data, name);
        } catch {
            toast.error("Error al descargar archivo");
        }
    };

    return {
        modal,
        modalYape,
        financial,
        services,
        financialSelected,
        pdfPassword,
        pdfErrors,
        yapeErrors,
        myProvider,
        getBank,
        getService,
        openModal,
        openModalYape,
        handlePdfFileChange,
        handleYapeFileChange,
        onPdfSubmit,
        onYapeSubmit,
        downloadFile
    };
}
