/**
 * Response of POST /channel-link-token.
 *
 * Mirrors the API verbatim, snake_case included: the relationship with the
 * backend is conformist, so the shape is adapted at the repository boundary and
 * nowhere else.
 */
export interface IChannelLinkToken {
    /** Telegram deep link, `https://t.me/<bot>?start=<token>`. Single use. */
    deep_link: string;
    /** ISO 8601. The API mints it 15 minutes ahead. */
    expires_at: string;
}

/**
 * One capture channel the user is already reachable on.
 *
 * The API never sends `external_id` — the chat id or phone behind the identity —
 * so there is no field here to hold one.
 */
export interface IChannelIdentity {
    /** `telegram`, `whatsapp`. */
    channel: string;
    /** ISO 8601. */
    linked_at: string;
}

/** Response of GET /channel-identities. */
export interface IChannelIdentityList {
    data: IChannelIdentity[];
}
