declare const sitemapDateBrand: unique symbol;

export type SitemapDate = string & { readonly [sitemapDateBrand]: true };

export type SitemapEntry = {
  path: string;
  lastModified?: SitemapDate;
};

export type SitemapRouteData<Locale extends string> = {
  lastModified?: SitemapDate | Readonly<Partial<Record<Locale, SitemapDate>>>;
};
