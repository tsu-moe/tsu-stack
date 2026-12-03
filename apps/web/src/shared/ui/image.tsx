import { ENV } from "varlock/env";

import { type WrapperImageProps } from "@tsu-stack/ui/components/image";
import { Image as RawImage } from "@tsu-stack/ui/components/image";

export function Image(props: WrapperImageProps) {
  return (
    <RawImage
      {...props}
      siteBaseUrl={ENV.VITE_WEB_URL}
      imgProxyBaseUrl={ENV.VITE_IMGPROXY_URL === "" ? undefined : ENV.VITE_IMGPROXY_URL}
      imgProxySignature={ENV.VITE_IMGPROXY_SIGNATURE?.length ? ENV.VITE_IMGPROXY_SIGNATURE : "_"}
    />
  );
}
