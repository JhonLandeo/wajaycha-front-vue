import axios from "axios";
import type { IValidationErrors } from "@/interfaces/IShopping";

const UNPROCESSABLE = 422;

/**
 * The first message of every field of a Laravel 422, so a form can paint each
 * error under its own input. Anything that is not a validation failure gives
 * back nothing: a timeout or a 500 has no field to blame, and the caller tells
 * those apart by the empty result.
 */
export const validationErrorsOf = (error: unknown): Record<string, string> => {
    if (!axios.isAxiosError(error) || error.response?.status !== UNPROCESSABLE) {
        return {};
    }

    const errors = (error.response.data as IValidationErrors | undefined)?.errors ?? {};
    const first: Record<string, string> = {};

    for (const [field, messages] of Object.entries(errors)) {
        if (messages.length > 0) {
            first[field] = messages[0];
        }
    }

    return first;
};
