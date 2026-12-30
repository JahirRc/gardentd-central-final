import { useEffect, useState } from "react";
import { WIKI_IDS_URL } from "../utils/images";

export function useWikiImages() {
  const [thumbnails, setThumbnails] = useState({});
  useEffect(() => {
    let alive = true;
    fetch(WIKI_IDS_URL)
      .then((res) => res.json())
      .then((json) => { if (alive) setThumbnails(json?.thumbnails || {}); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return thumbnails;
}