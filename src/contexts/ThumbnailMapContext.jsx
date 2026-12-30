import { createContext, useContext } from "react";

const ThumbnailMapContext = createContext({});

export const ThumbnailMapProvider = ThumbnailMapContext.Provider;
export const useThumbnailMap = () => useContext(ThumbnailMapContext);

export default ThumbnailMapContext;