export type ErrorDetails = Readonly<Record<string, string | number | null>>;

/**
 * Base class for domain errors. Every subclass is predefined: it fixes its
 * own `statusCode` and `summary`, and only `details` vary between throws.
 */
export abstract class DomainError extends Error {
  protected constructor(
    readonly statusCode: number,
    readonly summary: string,
    readonly details: ErrorDetails,
  ) {
    super(summary);
    this.name = new.target.name;
  }
}
