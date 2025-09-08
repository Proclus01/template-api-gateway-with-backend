type Severity = "DEBUG" | "INFO" | "WARNING" | "ERROR";

function base(entry: Record<string, unknown>) {
    return { time: new Date().toISOString(), ...entry };
}
export function logInfo(message: string, data?: Record<string, unknown>) {
    console.log(JSON.stringify(base({ severity: "INFO", message, ...data })));
}
export function logWarn(message: string, data?: Record<string, unknown>) {
    console.warn(JSON.stringify(base({ severity: "WARNING", message, ...data })));
}
export function logError(message: string, data?: Record<string, unknown>) {
    console.error(JSON.stringify(base({ severity: "ERROR", message, ...data })));
}