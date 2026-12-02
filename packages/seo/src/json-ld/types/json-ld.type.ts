type JsonLdValue = JsonLdObject | readonly JsonLdValue[] | string | number | boolean | null;

export type JsonLdObject = { readonly [key: string]: JsonLdValue | undefined };
export type JsonLd = JsonLdObject | readonly JsonLdObject[];
