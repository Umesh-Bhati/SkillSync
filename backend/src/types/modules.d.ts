// Type declarations for modules without their own type definitions

declare module 'pdf-parse' {
    interface PDFData {
        numpages: number;
        numrender: number;
        info: Record<string, unknown>;
        metadata: unknown;
        version: string;
        text: string;
    }

    function pdfParse(dataBuffer: Buffer, options?: Record<string, unknown>): Promise<PDFData>;
    export = pdfParse;
}

declare module '@google-cloud/storage' {
    export class Storage {
        constructor(options?: Record<string, unknown>);
        bucket(name: string): Bucket;
    }

    export interface Bucket {
        file(name: string): File;
        getFiles(options?: Record<string, unknown>): Promise<[File[], unknown]>;
    }

    export interface File {
        name: string;
        download(): Promise<[Buffer]>;
        save(data: string | Buffer, options?: Record<string, unknown>): Promise<void>;
        createWriteStream(options?: Record<string, unknown>): NodeJS.WritableStream;
    }
}

declare module '@google-cloud/pubsub' {
    export class PubSub {
        constructor(options?: Record<string, unknown>);
        topic(name: string): Topic;
    }

    export interface Topic {
        publish(data: Buffer): Promise<string>;
    }
}

declare module '@google-cloud/functions-framework' {
    export function cloudEvent(name: string, handler: (event: any) => Promise<void>): void;
    export function http(name: string, handler: (req: any, res: any) => Promise<void>): void;
}

declare module 'mongoose' {
    export interface Document {
        _id: unknown;
        save(): Promise<this>;
        isModified(path: string): boolean;
    }

    export class Schema<T = any> {
        constructor(definition: Record<string, unknown>, options?: Record<string, unknown>);
        pre(event: string, fn: (this: T, next: (err?: Error) => void) => void): this;
        methods: Record<string, Function>;
    }

    export function model<T extends Document>(name: string, schema: Schema<T>): Model<T>;
    export function connect(uri: string): Promise<typeof import('mongoose')>;

    export interface Model<T extends Document> {
        new(data: Partial<T>): T;
        create(data: Partial<T>): Promise<T>;
        findOne(conditions: Record<string, unknown>): Promise<T | null>;
        findById(id: unknown): Promise<T | null>;
        find(conditions?: Record<string, unknown>): Promise<T[]>;
        updateOne(conditions: Record<string, unknown>, update: Record<string, unknown>): Promise<unknown>;
        deleteOne(conditions: Record<string, unknown>): Promise<unknown>;
    }

    export default {
        Document,
        Schema,
        model,
        connect,
    } as {
        Document: typeof Document;
        Schema: typeof Schema;
        model: typeof model;
        connect: typeof connect;
    };
}
