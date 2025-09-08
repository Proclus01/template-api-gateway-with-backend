export class HttpError extends Error {
    public readonly status: number;
    public readonly code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }

    static badRequest(message = "Bad Request", code = "BAD_REQUEST") {
        return new HttpError(400, code, message);
    }
    static unauthorized(message = "Unauthorized", code = "UNAUTHORIZED") {
        return new HttpError(401, code, message);
    }
    static forbidden(message = "Forbidden", code = "FORBIDDEN") {
        return new HttpError(403, code, message);
    }
    static notFound(message = "Not Found", code = "NOT_FOUND") {
        return new HttpError(404, code, message);
    }
}