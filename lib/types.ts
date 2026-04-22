export interface GeoFeature {
  id: string;
  type: "Feature";
  properties: Record<string, string | number | boolean | null>;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

export interface GeoFeatureCollection {
  type: "FeatureCollection";
  name?: string;
  features: GeoFeature[];
}
