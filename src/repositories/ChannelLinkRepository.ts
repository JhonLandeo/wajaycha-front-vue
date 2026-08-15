import apiClient from "@/axiosConfig";
import type { AxiosResponse } from "axios";

export default class ChannelLinkRepository {
    /**
     * Mints a link token for the authenticated user. It takes no arguments on
     * purpose: the API binds the token to whoever holds the JWT, never to an id
     * the client sends.
     */
    static async issue(): Promise<AxiosResponse> {
        return apiClient.post('/channel-link-token');
    }

    /** The channels the authenticated user is already reachable on. */
    static async identities(): Promise<AxiosResponse> {
        return apiClient.get('/channel-identities');
    }
}
