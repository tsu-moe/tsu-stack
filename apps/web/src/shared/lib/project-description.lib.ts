import { m } from "@tsu-stack/i18n/messages";
import { type Locale } from "@tsu-stack/i18n/runtime";

import { projectIdentity } from "@/config/app.config";

export function getProjectDescription(locale?: Locale) {
  return projectIdentity.description ?? m.home_page__hero_description({ siteName: projectIdentity.name }, { locale });
}
