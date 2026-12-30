export const CDN_PREFIX = "https://tr.rbxcdn.com/180DAY-";
export const CDN_SUFFIX = "/420/420/Image/Png/noFilter";
export const WIKI_IDS_URL = "https://fntd2-images-api.pages.dev/garden-td-ids.json";
export const driveImageUrl = (id) => `https://drive.google.com/thumbnail?id=${id}&sz=w500`;

export const isValidImageId = (id) =>
  typeof id === "string" && id.trim() !== "" && id.trim().toUpperCase() !== "N/A";

export const cleanAssetId = (assetId) =>
  assetId?.toString().replace("rbxassetid://", "").trim();

export const cdnUrl = (hash, size = 420) =>
  `${CDN_PREFIX}${hash}/${size}/${size}/Image/Png/noFilter`;

export const getMainImageUrl = (hash) => cdnUrl(hash, 420);

export const resolveAssetUrl = (assetId, imageMap, size = 420) => {
  const cleanId = cleanAssetId(assetId);
  if (!cleanId || !imageMap) return null;
  const hash = imageMap[cleanId];
  if (!hash) return null;
  return cdnUrl(hash, size);
};

export const resolveImageSrc = (idOrUrl, imageMap) => {
  if (!idOrUrl) return "";
  const s = String(idOrUrl).trim();
  const id = cleanAssetId(s);
  return /^\d+$/.test(id) ? (resolveAssetUrl(id, imageMap) || s) : s;
};

export const getImageSrc = (image, thumbnailMap) => {
  if (image && typeof image === "object") {
    const hash = isValidImageId(image.main) ? thumbnailMap?.[image.main] : null;
    if (hash) return getMainImageUrl(hash);
    if (isValidImageId(image.backup)) return driveImageUrl(image.backup);
    return "";
  }
  return isValidImageId(image) ? driveImageUrl(image) : "";
};

export const handleImageError = (e, image) => {
  if (image && typeof image === "object" && isValidImageId(image.backup)) {
    const backupUrl = driveImageUrl(image.backup);
    if (e.target.src !== backupUrl) {
      e.target.onerror = null;
      e.target.src = backupUrl;
    }
  }
};