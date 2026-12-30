import React from "react";
import { cleanAssetId, getMainImageUrl } from "../../utils/images";
import { useThumbnailMap } from "../../contexts/ThumbnailMapContext";

export default React.memo(function UnitImage({
  assetId,
  imageMap,
  className = "item-image",
  alt = "",
  size = 420,
  style,
  fit = "cover",
  padding = 0,
  fallback,
}) {
  const ctxMap = useThumbnailMap();
  const map = imageMap || ctxMap;
  const cleanId = cleanAssetId(assetId);
  const hash = map?.[cleanId];

  if (!hash) return fallback !== undefined ? fallback : null;

  const url = size && size !== 420
    ? `https://tr.rbxcdn.com/180DAY-${hash}/${size}/${size}/Image/Png/noFilter`
    : getMainImageUrl(hash);

  return (
    <img
      loading="lazy"
      src={url}
      alt={alt}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        objectFit: fit,
        display: "block",
        ...(padding ? { padding: typeof padding === "number" ? `${padding}px` : padding } : {}),
        ...style,
      }}
    />
  );
});