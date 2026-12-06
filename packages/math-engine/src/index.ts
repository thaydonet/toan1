export {
  MAX_AST_DEPTH,
  MAX_EXPRESSION_LENGTH,
  MAX_SAMPLES,
  MathEngineError,
  assertFiniteNumber,
  assertValidRange,
  isFiniteNumber,
  type MathEngineErrorCode,
} from './validation.js';

export {
  collectVariables,
  evaluateAst,
  evaluateExpression,
  formatAst,
  parseExpression,
  type AstNode,
  type BinaryOperator,
  type MathConstantName,
  type MathFunctionName,
  type ParsedExpression,
  type UnaryOperator,
} from './expression.js';

export {
  sampleFunction,
  type SampleOptions,
  type SamplePoint,
  type SampledFunctionResult,
} from './functions.js';

export {
  differentiate,
  numericalDerivative,
  numericalIntegral,
  simplifyAst,
  type NumericalDerivativeOptions,
  type NumericalIntegralOptions,
  type NumericalIntegralResult,
} from './calculus.js';

export {
  clamp,
  findRootBisection,
  nearlyEqual,
  roundTo,
  type BisectionOptions,
  type RootResult,
} from './numeric.js';

export {
  addVectors,
  angleBetweenVectors,
  dotProduct,
  normalizeVector,
  scaleVector,
  subtractVectors,
  vectorMagnitude,
  type Vector2D,
} from './vectors.js';

export {
  MATH_CONFIG_SCHEMA_VERSION,
  deserializeGraphConfig,
  serializeGraphConfig,
  validateGraphConfig,
  type GraphCurveConfig,
  type GraphViewport,
  type SerializedGraphConfig,
} from './serialization.js';
