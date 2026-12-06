export {
  DEFAULT_SERIES_COLORS,
  buildGraphScene,
  type GraphSeriesRenderData,
} from './graph-adapter.js';

export {
  GEOMETRY_CONFIG_SCHEMA_VERSION,
  MAX_GEOMETRY_POINTS,
  MAX_GEOMETRY_SHAPES,
  deserializeGeometryConfig,
  distanceBetween,
  midpointOf,
  rotatePoint,
  serializeGeometryConfig,
  translatePoint,
  validateGeometryConfig,
  type GeoPoint,
  type GeoShape,
  type SerializedGeometryConfig,
} from './geometry-schema.js';

export {
  MAX_URL_STATE_LENGTH,
  decodeGeometryConfigFromUrlParam,
  decodeGraphConfigFromUrlParam,
  decodeStateFromParam,
  encodeGeometryConfigToUrlParam,
  encodeGraphConfigToUrlParam,
  encodeStateToParam,
} from './url-state.js';

export { prepareExportableSvg } from './svg-export.js';
