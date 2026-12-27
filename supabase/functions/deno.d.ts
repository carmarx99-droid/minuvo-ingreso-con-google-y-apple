/** Lo único de Deno que usan las funciones. El resto son estándares web. */
declare const Deno: { env: { get: (name: string) => string | undefined }; serve: (handler: (req: Request) => Response | Promise<Response>) => void };
