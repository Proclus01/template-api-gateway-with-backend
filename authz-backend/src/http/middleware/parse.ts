import express from "express";
export function jsonParser(limit: string) {
    return express.json({ limit });
}