export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  meta: Record<string, unknown>;
  error: ApiError | null;
}

export interface SystemHealth {
  service: string;
  status: string;
  version: string;
  stage: string;
}

export interface UserSummary {
  id: string;
  email: string | null;
  phoneNumber: string | null;
  accountStatus: "ACTIVE" | "GUEST" | "SUSPENDED" | "DELETED";
  isGuest: boolean;
}

export interface AuthPayload {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string | null;
  user: UserSummary;
}

export interface OtpDispatchPayload {
  destination: string;
  expiresInSeconds: number;
  deliveryChannel: string;
}

export type AgeCategory =
  | "INFANT"
  | "CHILD"
  | "ADOLESCENT"
  | "ADULT"
  | "OLDER_ADULT"
  | "UNKNOWN";

export interface ProfileView {
  id: string;
  fullName: string;
  dateOfBirth: string | null;
  sex: string | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string | null;
  timezone: string;
  ageCategory: AgeCategory;
}

export interface PreferencesView {
  preferredLanguage: SupportedLanguage;
  easyMode: boolean;
  voiceEnabled: boolean;
  theme: "LIGHT" | "DARK" | "SYSTEM";
}

export interface MeProfileResponse {
  profileCompleted: boolean;
  profile: ProfileView | null;
  preferences: PreferencesView;
  ageCategory: AgeCategory;
  localDateToday: string;
}

export interface UpsertProfileInput {
  fullName: string;
  dateOfBirth: string | null;
  sex: string | null;
  heightCm: number | null;
  weightKg: number | null;
  activityLevel: string | null;
  timezone: string;
}

export interface NutritionView {
  id: string;
  basisQuantity: number;
  basisUnit: string;
  servingSize: number | null;
  servingUnit: string | null;
  energyKcal: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  proteinG: number | null;
  carbohydratesG: number | null;
  fatG: number | null;
  saturatedFatG: number | null;
  transFatG: number | null;
  sodiumMg: number | null;
  printedAddedSugarRdaPct: number | null;
  dataSource: string;
  verificationStatus: string;
  hasUnknownSugar: boolean;
}

export interface FoodProductView {
  id: string;
  barcode: string | null;
  productName: string;
  brand: string | null;
  category: string | null;
  countryCode: string | null;
  imageUrl: string | null;
  ingredientsText: string | null;
  netWeightG: number | null;
  netWeightUnit: string | null;
  pieceWeightG: number | null;
  pieceCount: number | null;
  servingsPerPackage: number | null;
  servingsApproximate: boolean | null;
  sourceUrl: string | null;
  retrievedAt: string | null;
  dataSource: string;
  verificationStatus: string;
  nutrition: NutritionView | null;
  needsUserConfirmation: boolean;
}

export interface PortionCalculationRequest {
  biscuitCount?: number;
  pieceWeightG?: number;
  netWeightG?: number;
  pieceCount?: number;
  selectedServings?: number;
}

export interface NutritionSnapshot {
  weightG: number;
  unit: string;
  energyKcal: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  carbohydratesG: number | null;
  proteinG: number | null;
  fatG: number | null;
  saturatedFatG: number | null;
  transFatG: number | null;
  sodiumMg: number | null;
  printedAddedSugarRdaPct: number | null;
}

export interface DailyContext {
  recordedTotalSugarG: number;
  recordedAddedSugarG: number;
  recordedFreeSugarG: number;
  guidelineStatus: string;
  guidelineSourceBody: string | null;
  guidelineCode: string | null;
  guidelineVersion: string | null;
  ageCategory: string | null;
  guidelineMaxFreeSugarG: number | null;
  remainingAfterSelectionFreeSugarG: number | null;
  guidelineNote: string | null;
}

export interface PortionCalculationResponse {
  status: "CALCULATED" | "PIECE_WEIGHT_REQUIRED";
  productId: string;
  productName: string;
  categoryType:
    | "BISCUIT"
    | "COOKIE"
    | "CREAM_BISCUIT"
    | "CRACKER"
    | "WAFER"
    | "OTHER_PACKAGED_SNACK";
  pieceWeightG: number | null;
  pieceWeightSource: string;
  pieceWeightEstimated: boolean;
  selectedQuantity: number;
  selectedServings: number;
  declaredServingSize: number | null;
  declaredServingUnit: string | null;
  netWeightG: number | null;
  servingsPerPackage: number | null;
  servingsApproximate: boolean;
  biscuitsPerServing: number | null;
  per100g: NutritionSnapshot | null;
  perBiscuit: NutritionSnapshot | null;
  perServing: NutritionSnapshot | null;
  forSelectedQuantity: NutritionSnapshot | null;
  forSelectedServings: NutritionSnapshot | null;
  wholePack: NutritionSnapshot | null;
  dailyContext: DailyContext | null;
  warnings: string[];
  explanation: string[];
  autoLogged: boolean;
}

export interface BarcodeLookupResponse {
  resolutionStatus:
    | "VERIFIED"
    | "NEEDS_USER_CONFIRMATION"
    | "NOT_FOUND"
    | "EXTERNAL_ERROR";
  message: string;
  product: FoodProductView | null;
  autoLogged: boolean;
}

export interface ParsedNutritionFields {
  basisQuantity: number;
  basisUnit: string;
  servingSize: number | null;
  servingUnit: string | null;
  energyKcal: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  proteinG: number | null;
  carbohydratesG: number | null;
  fatG: number | null;
  confidenceScore: number;
  warnings: string[];
}

export interface ParseOcrResponse {
  scanId: string;
  resolutionStatus: string;
  needsUserConfirmation: boolean;
  autoLogged: boolean;
  extracted: ParsedNutritionFields;
}

export interface ConfirmOcrScanRequest {
  scanId: string | null;
  barcode: string | null;
  productName: string;
  brand: string | null;
  basisQuantity: number;
  basisUnit: string;
  servingSize: number | null;
  servingUnit: string | null;
  energyKcal: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  proteinG: number | null;
  carbohydratesG: number | null;
  fatG: number | null;
}

export interface ConfirmOcrScanResponse {
  scanId: string | null;
  autoLogged: boolean;
  product: FoodProductView;
}

export interface CalculatedNutritionResult {
  productId: string;
  nutritionFactId: string;
  consumedQuantity: number;
  quantityUnit: string;
  energyKcal: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  proteinG: number | null;
  carbohydratesG: number | null;
  fatG: number | null;
  hasUnknownSugar: boolean;
  freeSugarPercentOfGuideline: number | null;
  guidelineMaxGrams: number | null;
  guidelineSource: string | null;
  guidelineVersion: string | null;
  dataSource: string;
  verificationStatus: string;
  autoLogged: boolean;
}

export interface FoodLogView {
  id: string;
  clientLogId: string | null;
  productId: string | null;
  productName: string;
  consumedQuantity: number;
  quantityUnit: string;
  consumedAt: string;
  localDate: string;
  timezone: string;
  mealType: string | null;
  energyKcal: number | null;
  proteinG: number | null;
  carbohydratesG: number | null;
  fatG: number | null;
  totalSugarG: number | null;
  addedSugarG: number | null;
  freeSugarG: number | null;
  hasUnknownSugar: boolean;
  dataSource: string | null;
}

export interface DailySummaryView {
  localDate: string;
  timezone: string;
  totalSugarG: number;
  addedSugarG: number;
  freeSugarG: number;
  guidelineMaxG: number | null;
  unknownSugarItems: number;
  loggedItemsCount: number;
  guidelineSource: string | null;
  guidelineVersion: string | null;
}

export interface GoalView {
  id: string;
  goalType: string;
  targetValue: number;
  unit: string;
  guidelineRuleId: string | null;
}

export interface WeeklyReportResponse {
  startDate: string;
  endDate: string;
  timezone: string;
  totalSugarG: number;
  totalAddedSugarG: number;
  totalFreeSugarG: number;
  averageDailyTotalSugarG: number;
  unknownSugarItems: number;
  days: {
    localDate: string;
    totalSugarG: number;
    addedSugarG: number;
    freeSugarG: number;
    unknownSugarItems: number;
    loggedItemsCount: number;
    guidelineMaxG: number | null;
  }[];
}

export type SupportedLanguage = "en" | "ta";
export type ThemeMode = "light" | "dark";
