export type AccessCheckRequest = {
    action: string;
    resourceId: string;
};

export type AccessCheckResponse = {
    allowed: boolean;
    reasons: string[];
    subject?: { uid: string; roles?: string[] };
};

export type VerifiedUser = {
    uid: string;
    email?: string;
    roles?: string[];
};