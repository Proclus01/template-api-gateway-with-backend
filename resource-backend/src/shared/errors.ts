export class HttpError extends Error {
    constructor(public status: number, public code: string, message: string) {
        super(message);
    }
    static badRequest(msg = "Bad Request") { return new HttpError(400, "BAD_REQUEST", msg); }
    static notFound(msg = "Not Found") { return new HttpError(404, "NOT_FOUND", msg); }
}